# AS YOU WISH — Complete Browser Game Project

This ZIP combines the current game code and the requested character upgrade in one project.

## Included in this build

- Browser-based 3D open-world city using Three.js.
- Android virtual joystick and touch-drag camera controls.
- Keyboard controls: WASD/arrows, Shift to run, E to enter/exit buildings.
- City blocks, roads, lighting, shadows and fog.
- Building shell collision and basic enterable furnished rooms.
- Cannon-es physics foundation for the player and world collision.
- Male and female character selection.
- GLB character loader with rig cloning and automatic idle/walk/run animation selection.
- Fallback character if a GLB file has not been added.
- Socket.IO multiplayer room and player-position synchronization foundation.
- GitHub Pages Actions deployment workflow.
- MIT-licensed game source code.

## Important: add the two 3D character files

The model files are separate third-party downloads, so they are not embedded in this ZIP.

1. Download [Male Adult 01 GLB](https://models.codelove.in/models/male-adult-01/).
2. Download [Female Adult 03 GLB](https://models.codelove.in/models/female-adult-03/).
3. Put the files in `public/models/` and rename them exactly:
   - `male-adult-01.glb`
   - `female-adult-03.glb`

The model publisher lists both as rigged 80-bone models with PBR textures, animation compatibility and MIT licensing. Keep the license included with each downloaded asset. These are optimized real-time game assets, not GTA 6 photorealistic hero models.

## Easiest way to publish from Android

1. Download and extract this ZIP.
2. Open your GitHub repository in Chrome.
3. Upload the extracted project files and folders to the repository root. Keep the folder structure.
4. Also upload the two GLB files to `public/models/` as described above.
5. Commit the upload to the `main` branch.
6. Open the repository's **Settings → Pages** and choose **GitHub Actions** as the source.
7. Open **Actions** and wait for the Pages deployment workflow to finish.

The workflow builds the Vite project and publishes the `dist` folder. GitHub Pages hosts the browser game only.

## Run locally / build

Requires Node.js 18+:
```bash
npm install
npm run dev
```
Production build:
```bash
npm run build
```

## Multiplayer setup

GitHub Pages cannot host a Node.js WebSocket server. Deploy the included `server/index.js` to a Node.js hosting service, then open the game and use **Connect online**. Enter the server URL and a room name.

This server is an early multiplayer foundation: it syncs player presence and positions. It does not yet provide accounts, authoritative physics, anti-cheat, matchmaking, persistent data, or synchronized vehicles/interactions.

## Current limitations — please read

This is a development prototype, not a finished AAA game. The city is procedurally built from simple geometry. Interiors are basic furnished rooms, not fully designed buildings. There is no finished vehicle driving system, populated NPC schedule system, or completed adult relationship system in this milestone. The character models need to be downloaded separately as explained above. Graphics and frame rate depend on the Android device.

Adult romance, when added, will be adult-only and non-explicit, with clear, freely given and revocable consent.

## License

The game source code is MIT licensed. Third-party character models retain their own licenses; see `ASSET-CREDITS.md`.
