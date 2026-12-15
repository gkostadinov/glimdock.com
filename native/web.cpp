// Browser adapter for the unmodified upstream C++ games, without the board HUD.
#include <cstdint>
#include <emscripten.h>
#ifdef RIDGE
#include "game_ridgeback.h"
namespace engine = games;
#else
#include "examples.h"
namespace engine = lampwork;
#endif

namespace {
std::unique_ptr<engine::Game> game;
uint16_t pixels[engine::W * engine::H];
uint32_t rgba[engine::W * engine::H];
int64_t now() { return int64_t(emscripten_get_now() * 1000); }
}

extern "C" {
EMSCRIPTEN_KEEPALIVE int init(int seed, int demo, int example) {
    engine::clock_us = now;
#ifdef RIDGE
    game = games::make_ridgeback();
#else
    game = lampwork_examples::find(example == 1 ? "model" : example == 2 ? "hello" : "drive")->make();
#endif
    game->reset(seed, demo != 0);
#ifdef RIDGE
    // Use Ridgeback’s own region placement after dismissing the camp picker.
    if (!demo && example >= 1 && example <= 3) {
        engine::Input start{};
        game->step(1.f / 30, start);
        start.choice = -2;
        game->step(1.f / 30, start);
        game->debug(64, example);
    }
#endif
    return engine::W;
}

EMSCRIPTEN_KEEPALIVE uint32_t* frame(float steer, float pedal, int action) {
    engine::Input input{};
    input.x = steer;
    input.y = pedal;
    input.action = action != 0;
#ifdef RIDGE
    // Free drive. Skip the native job picker, which uses the board UI.
    if (game->menu() && game->menu()->open) input.choice = -2;
#endif
    game->step(1.f / 30, input);
    game->render(pixels);
    for (int i = 0; i < engine::W * engine::H; ++i) {
        const auto v = pixels[i];
        rgba[i] = 0xff000000u | ((v & 31) * 255 / 31 << 16)
                | (((v >> 5) & 63) * 255 / 63 << 8) | ((v >> 11) * 255 / 31);
    }
    return rgba;
}
}
