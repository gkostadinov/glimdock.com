# Glimdock Workshop

A miniature workshop for seven open-source projects by Georgi Kostadinov. [Glimdock Workshop](https://glimdock.com/) is the collection. [Glimdock](https://glimdock.com/glimdock/) is the homelab display. This repository builds the public showcase. Hosting is managed separately so existing setup, firmware and documentation URLs can stay available.

![The miniature workshop](public/images/workshop.webp)

## Local preview

Use Node 24 and npm. The binary demos and art are checked in, so a normal build works without project checkouts, Emscripten or a GitHub token.

```sh
npm ci
npm run check
npm run build
npm test
npm run preview -- --port 4397
```

Open [the loopback preview](http://127.0.0.1:4397/). Use `npm run dev` for development. Run `npx astro preview stop` to stop the background preview.

Scroll, swipe or use the arrow keys to visit a project. Press 1–7 to jump to a chapter. Tap a prop to enter its world, or use Projects. The workbench screen opens the project it previews, and the 02 badge opens the Mosaico launcher. Select the terminal or press the backtick key to browse activity. Type `help` for commands. Press E in the workshop to inspect Glimdock's enclosure. The lamp toggles the desk lighting. Workshop sound effects start off. The speaker control saves your preference in this browser across projects. The MosaicoCam audio comparison has its own playback control. Reduced motion keeps the room still.

## What's interactive

- Ridgeback connects the four illustrated stops to the original game’s free drive and region placement. Select a stop on the route or change the region inside the player. Autopilot follows the game's demo route. Use the arrow keys, WASD, touch controls or a standard gamepad. The board-specific HUD, audio, jobs and save system are outside this demo.
- Lampwork’s WebGL diagram lets you orbit the scene and compare geometry, light and fog. Run engine loads the real C++ drive, model and hills examples. The browser players step at 1/30 second per frame and report observed frame rate and last frame time.
- Glimdock embeds the firmware renderer with synthetic node and agent readings. Enlarge the display for a closer look. Engineering mode loads the published r45 enclosure meshes on demand. Select or tap a part to isolate it. Some internal parts are reference envelopes.
- Glimdock Mosaico plays recorded tours from an interactive launcher. Tap the page dots or swipe to find the second page. The calculator, gallery and file list are examples built for the browser.
- Swifty Home switches between three illustrations and four individually lit rooms. Kordlet simulates a review, a revision and a merge. Neither connects to a home or a task controller.
- MosaicoCam grades a sample image or an optional live camera stream. Previewing a camera requires a secure context such as localhost or HTTPS and explicit browser permission. The preview requests video only, stops when hidden and sends no frames to a server. A separate RNNoise comparison runs locally on synthesized audio or up to the first 12 seconds of a selected audio file. No microphone access is requested.

## Architecture

Astro generates ordinary links and pages. Three.js projects the artwork onto selected workshop surfaces and renders the animated LCD, moving crystal, dust, indicator lights and camera movement. Portrait and landscape have separate compositions. The room supports constrained views. It is not a complete free-orbit room model. Lampwork uses a procedural landscape, and the enclosure inspector renders CAD meshes. The two game modules each run in a dedicated worker only while the player is open.

`npm run activity` refreshes a public GitHub snapshot from the seven allowlisted repositories. It stores just project, event kind, public URL, title and date. Rebuild to show changes. A failed refresh leaves the previous snapshot in place. The terminal, recent entries and Activity page use the same snapshot.

## Rebuilding native assets

Use Emscripten 7.0.5 with its environment activated and the upstream revisions in [CREDITS.md](CREDITS.md). The adapters compile the C++17 sources without patching either upstream tree. The following commands assume sibling checkouts.

```sh
RIDGEBACK=../ridgeback LAMPWORK=../lampwork npm run ports
MOSAICO_CAM=../mosaico-cam sh scripts/noise.sh
GLIMDOCK=../glimdock node scripts/enclosure.mjs
npm run build
npm test
```

The smoke tests check local page links and run native modules in memory. They compare the same number of frames with idle, forward and steering inputs, check each region and renderer example for distinct output and measure attenuation of a steady noise signal. The hosted site also serves setup guides, downloads, flashing tools and other historical URLs. Pushing this repository alone does not publish a new site version.
