# Glimdock

A miniature workshop for seven open-source projects by Georgi Kostadinov. This repository builds a static portfolio preview. It has no production deployment, payment flow or sign-up database.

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

Scroll or use the arrow keys to visit a project, click a prop to open it, or use Projects. Select the terminal or press the backtick key to browse activity. Press E in the workshop to inspect Glimdock's enclosure. The lamp toggles the desk lighting. Sound starts off. Reduced motion keeps the room still.

## What's interactive

- Ridgeback runs a free drive using the original game and engine. Use the arrow keys, WASD, touch controls or a standard gamepad. The board-specific HUD, audio, jobs and save system are outside this demo.
- Lampwork’s WebGL diagram lets you compare geometry and shading. Run engine loads the real C++ drive, model and hills examples. The browser players step at 1/30 second per frame and report observed frame rate and last frame time.
- Glimdock embeds the firmware renderer with synthetic data. Engineering mode loads the published r45 enclosure meshes on demand. Some internal parts are reference envelopes.
- Glimdock Mosaico shows recorded tours. Swifty Home is an illustration, Kordlet replays a fictional task, and MosaicoCam grades a sample image with browser filters. No home devices, controllers or capture devices are connected.

## Architecture

Astro generates ordinary links and pages. Three.js projects baked artwork onto selected workshop surfaces and renders a rotating crystal, indicator lights and camera movement. Portrait and landscape have separate compositions. The room supports constrained views. It is not a complete free-orbit room model. Lampwork uses a procedural landscape, and the enclosure inspector renders CAD meshes. The two game modules each run in a dedicated worker only while the player is open.

`npm run activity` refreshes a public GitHub snapshot from the seven allowlisted repositories. It stores just project, event kind, public URL, title and date. Rebuild to show changes. A failed refresh leaves the previous snapshot in place. The terminal, recent entries and Activity page use the same snapshot.

## Rebuilding native assets

Use Emscripten 7.0.5 with its environment activated and the upstream revisions in [CREDITS.md](CREDITS.md). The adapters compile the C++17 sources without patching either upstream tree. The following commands assume sibling checkouts.

```sh
RIDGEBACK=../ridgeback LAMPWORK=../lampwork npm run ports
GLIMDOCK=../glimdock node scripts/enclosure.mjs
npm run build
npm test
```

The smoke tests check local page links and run native modules in memory. They compare the same number of frames with idle, forward and steering inputs. The website preview doesn't replace the existing setup guides, downloads, flashing tools or legacy routes on the live domain.
