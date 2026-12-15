#!/bin/sh
set -eu
src="${MOSAICO_CAM:-../mosaico-cam}/App/Audio/RNNoise"
emcc -O3 -I"$src/include" -I"$src/src" "$src"/src/*.c --no-entry \
  -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web \
  -sEXPORTED_FUNCTIONS=_rnnoise_create,_rnnoise_process_frame,_rnnoise_destroy,_malloc,_free \
  -sEXPORTED_RUNTIME_METHODS=HEAPF32 -o public/ports/noise.mjs
cp "$src/COPYING" public/ports/rnnoise.txt
