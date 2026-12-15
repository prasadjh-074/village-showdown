# Village Showdown

Open **dist/index.html** in a browser to play offline. The game starts at the merchant’s table. Click a move or tap it on a phone. The first player to five points wins, and ties leave both scores unchanged.

## Controls

| Action | Control |
| --- | --- |
| Choose Rock, Paper or Scissors | 1, 2 or 3 |
| Move keyboard focus | Tab, or left and right arrows between moves |
| Play the focused move or activate a button | Enter or Space |
| Toggle sound | Speaker button or M |
| Toggle fullscreen | Fullscreen button or F, where supported |
| Reset the match | Circular arrow in the top right |
| Play again | Rematch after the fifth point |

Tap the merchant for a line of dialogue. Sound starts after an interaction and the mute preference is stored locally when browser settings allow it. The game respects the system’s reduced-motion setting.

## Building from source

Use Node.js 20 or newer and npm. Run the commands from the directory containing package.json.

```sh
npm ci
npm test
npm run build
```

The build writes **dist/index.html**. That single file includes Three.js, both pixel fonts, the styles, the artwork, the game logic and third-party notices. It runs without a server or internet connection. To host it, copy that file to the root of a static website.

## Project map

- **src/match.js** handles random moves, scoring and round timing.
- **src/main.js** connects the controls, announcements and effects to the match.
- **src/world.js**, **src/voxels.js**, **src/landscape.js**, **src/table.js** and **src/merchant.js** create and animate the 3D scene.
- **src/art.js** and **src/items.js** draw the pixel art and build the inventory models.
- **src/software.js** projects the same models on a 2D canvas if WebGL 2 is unavailable. The background stays still in this mode.
- **src/audio.js** synthesizes the game sounds.
- **src/index.html** and **src/style.css** contain the interface.
- **test/** contains tests using Node’s test runner.

The characters, scenery, textures, item art and sounds are original. Three.js is used under the MIT license. Press Start 2P and VT323 are bundled under the SIL Open Font License. The original notices are included in the standalone file and the licenses directory.
