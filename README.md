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

Open the URL printed by Vite. Read the door log and use the intercom. Advance in one- or ten-second steps to play. To compare outcomes, advance to 40 s, try routing the reserve, and finish at 60 s. Rewind to 39 s with the timeline, select **Ramificar aqui**, route the reserve, and finish the new branch. Select either branch to see its events and compare the first actions after the split. Branches are kept in memory for the current page session.

The terminal demo plays the original and its branch. Only the time of the third action changes, from second 40 to second 39.

## Simulation and replay

- Time is an integer from 0 to 60. Scheduled events run in declaration order before player actions at the same second. Player actions at that second follow their explicit log order.
- A replay contains the scenario ID, the rules version and the ordered action log. `parseReplay` validates decoded JSON, and `simulate(replay, second)` reconstructs the scene through that second, inclusive.
- `forkReplay` retains a prefix of the original action log and appends the replacement actions. The caller can keep both logs and use the prefix length to locate their divergence. The terminal outcome is exposed at second 60.
- Version 1 is the only supported ruleset. Preserve its rules when adding a new version if existing replays need to stay playable.

The automated tests cover the JSON round trip, both outcomes, same-second ordering, reconstruction before divergence, preservation of the original log and malformed replay data.
