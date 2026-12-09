# One Minute Before

A short time-loop story set in the fictional Aurora station. Lia is trapped in a vestibule. The intercom confirms her location, the door log identifies the auxiliary circuit that powers the lock, and the electrical panel lets the player route reserve power to that circuit. At second 40, the main supply fails and the door checks its power. Routing the reserve before that check rescues Lia. If the circuit has no power at the check, she remains isolated. The scene ends at second 60.

## Run locally

Use Node.js 24 or newer.

```sh
npm ci
npm run dev
npm test
npm run build
npm run demo
```

Open the URL printed by Vite. Click the room or focus it with Tab. Move with WASD or the arrow keys and press E beside the intercom, panel or door. The game displays the interaction prompt when you are in range. Use the timeline controls to advance in one- or ten-second steps. Walking does not advance the clock.

To compare outcomes, stand next to the panel, advance to 40 s, focus the room and press E to try routing the reserve. Rewind to 39 s and select **Ramificar aqui**. Focus the room and press E again. Advance both branches to 60 s and select each branch to compare its actions and outcome.

Phaser renders the pixel-art room, movement and collision. React hosts the timeline and sends interactions to the TypeScript simulation. The avatar stays where you walked it when you review or switch branches. The version 1 replay records the three scene interactions, while branches live in the current page session.

The terminal demo plays the original and its branch. Only the time of the third action changes, from second 40 to second 39.

## Simulation and replay

- Time is an integer from 0 to 60. Scheduled events run in declaration order before player actions at the same second. Player actions at that second follow their explicit log order.
- A replay contains the scenario ID, the rules version and the ordered action log. `parseReplay` validates decoded JSON, and `simulate(replay, second)` reconstructs the scene through that second, inclusive.
- `forkReplay` retains a prefix of the original action log and appends the replacement actions. The caller can keep both logs and use the prefix length to locate their divergence. The terminal outcome is exposed at second 60.
- Version 1 is the only supported ruleset. Preserve its rules when adding a new version if existing replays need to stay playable.

The automated tests cover the JSON round trip, both outcomes, same-second ordering, reconstruction before divergence, preservation of the original log and malformed replay data.
