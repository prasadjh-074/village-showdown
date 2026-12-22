# Village Showdown

Open **dist/index.html** in a modern browser. The game includes its own 3D village, artwork, fonts, sounds and game logic. There is no account or installation step.

## Play a friend

1. Select **Play a friend**, choose a nickname and hat, and choose a target of 3, 5 or 7 points.
2. Select **Create room** and keep the tab open. On a public HTTPS site, use **Copy link** to share a direct join link. If link copying is unavailable, share the six-character code with **Copy code**.
3. Your friend can tap the link to open the game with the code filled in, then select **Join room**. They can also choose **Play a friend** and enter the code. If they need a copy of the game, use **Save invite file** and send that HTML file. It opens with the code already filled in. Open it in a browser that can run JavaScript, outside any messaging app’s file preview.
4. Check the two nicknames and select **Ready up** on both devices. Pick a move each round. Once both picks are locked, the hands count down and both choices appear together. A draw awards no points.
5. Choose **Rematch** and have the other player accept. The round scores reset and match wins carry over until one player leaves the room.

The room button opens the current connection status, match wins, the last five rounds and the leave control. Use quick chat for preset reactions. Each room has two seats. Only share the link, code or invite file with the intended opponent.

## Play solo

Choose a move on the main screen to challenge the merchant offline. The first player to five points wins. Tap the merchant for a line of dialogue. Leaving an online room brings back your solo game in the same tab.

## Controls

| Action | Control |
| --- | --- |
| Choose Rock, Paper or Scissors | Tap the slot or press 1, 2 or 3 |
| Open multiplayer or room details | Play a friend, Room, or P |
| Send a reaction during multiplayer | Chat button or C |
| Navigate controls | Tab, or left and right arrows between moves |
| Activate the focused button | Enter or Space |
| Dismiss a menu | Escape |
| Toggle sound | Speaker button or M |
| Toggle fullscreen where supported | Fullscreen button or F |
| Reset solo play | Circular arrow in the top right |

Sound starts after interaction. The game respects reduced-motion settings and uses a canvas fallback when WebGL 2 is unavailable.

## Connections and privacy

Solo play runs offline. Online rooms need internet and WebRTC data channels on both devices. [PeerJS](https://peerjs.com/docs/) handles connection setup with its public signaling service and default ICE servers. The game uses no camera or microphone. Direct connections can expose network addresses to the other player. Some restricted networks block WebRTC. If joining fails, check the code, keep the host tab open, and try a different network.

The host provides the shared clock. Each player sends a SHA-256 commitment bound to a fresh random nonce, the game, seat, turn and move. Choices are sent after both commitments arrive. Each browser checks them and calculates the score locally. The game has no central account or ranking service.

The nickname, hat and sound settings stay in local browser storage when available. The current seat, unacknowledged commands and match state use tab session storage to recover after a reload. A dropped connection retries automatically for up to 90 seconds, then offers a manual retry. Use **Leave room** or **Close room** to end a session. The invite file contains a copy of the game and its team code. It excludes player profiles, moves and reconnect credentials.

## Build and test

Use Node.js 20.19 or a more recent supported release with npm. Run these commands from the directory containing package.json.

```sh
npm ci
npm run build
npm test
```

The build writes a single portable **dist/index.html**. To self-host, serve that file from a public HTTPS site. Invite links use a fragment such as `#team=ABC234` to open the guest form with the code filled in. A private website still needs an invite file for visitors without access.

## Project map

- **src/duel.js** validates multiplayer commands and calculates the shared timeline and score.
- **src/room.js** handles connection setup, reserved seats, retries and replaying unacknowledged actions.
- **src/friends.js**, **src/friends.html** and **src/friends.css** implement the lobby, chat and room menu.
- **src/bundle.js** builds the portable game and invite files.
- **src/match.js** manages solo rounds and supplies the shared rules.
- **src/main.js**, **src/index.html** and **src/style.css** connect controls and feedback to both modes.
- **src/world.js**, **src/voxels.js**, **src/landscape.js**, **src/table.js**, **src/outfits.js** and **src/merchant.js** create and animate the scene.
- **src/art.js** and **src/items.js** draw the sprites and build the inventory models.
- **src/software.js** projects the models on a 2D canvas when WebGL 2 is unavailable.
- **src/audio.js** synthesizes the sound effects.
- **test/** covers solo and multiplayer rules, reconnects, room membership, quick chat and portable invites.

The characters, scenery, textures, item art and sounds are original. Third-party notices are included in the game file and the **licenses** directory.
