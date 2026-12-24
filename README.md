# Queen City Royale

Third-person battle royale set in downtown Cincinnati. Plain JavaScript and Three.js, no build step.

This is build 2: Fountain Square and the blocks around it, with a helicopter drop, a closing fog zone, one gun, chests, floor loot, and five bots.

## Put it online

1. Create a GitHub repository and upload everything in this folder, keeping the folders as they are.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Leave the framework set to **Other**, with no build command, then deploy.

On iPhone, open the link in Safari, then choose **Share > Add to Home Screen** to play full screen.

Opening `index.html` directly from your computer won't work, because browsers block game files loaded that way. To run it locally, use `python3 -m http.server` in this folder and open `http://localhost:8000`.

## Files

| File | What it does |
|---|---|
| `js/game.js` | Match rules, bots, shooting, camera, HUD. Gun and bot settings are at the top. |
| `js/world.js` | The map |
| `js/character.js` | The Highlander's animation |
| `js/gun.js`, `js/items.js` | Gun, chests, and pickups |
| `js/collide.js` | Collision and bot pathfinding |
| `js/input.js` | Touch, mouse, and keyboard controls |
| `js/drop.js` | Helicopter, parachute, and fog zone timing |
| `js/audio.js`, `js/fx.js` | Sound and effects |
| `assets/highlander.glb` | The rigged character |
| `lib/` | Three.js (MIT license) |
