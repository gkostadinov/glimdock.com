#!/bin/sh
set -eu
r="${RIDGEBACK:-../ridgeback}"
l="${LAMPWORK:-../lampwork}"
e=$r/engine/components/games_engine
g=$r/engine/components/game_ridgeback
c=$l/components/lampwork
mkdir -p public/ports
compile() {
  name=$1
  shift
  em++ -include cmath -include cstdlib -std=c++17 -O3 -ffast-math -sALLOW_MEMORY_GROWTH=1 -sSTACK_SIZE=2097152 \
    -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=worker -sEXPORTED_RUNTIME_METHODS=HEAPU8 \
    --no-entry native/web.cpp "$@" -o "public/ports/$name.mjs"
}
compile ridgeback -DRIDGE -I"$e" -I"$g" "$e"/*.cpp "$g"/*.cpp
compile lampwork -I"$l/examples/drive" -I"$l/examples/hello" -I"$l/examples/model" -I"$c" -I"$l/examples" "$c"/*.cpp "$l/examples/examples.cpp" "$l"/examples/*/*.cpp
cp "$r/NOTICE" public/ports/ridgeback.txt
cp "$l/NOTICE" public/ports/lampwork.txt
cp "$l/LICENSE" public/ports/Apache-2.0.txt
