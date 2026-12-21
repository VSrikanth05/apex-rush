# Apex Rush

[Play Apex Rush online](https://apex-rush-highway.cladoatcake2048.chatgpt.site) · [Controls](#riding-the-highways) · [Build and test](#development)

Ride a superbike through highway traffic, race three AI rivals, and collect diamonds to unlock bikes, upgrades and new highways. Play with a keyboard or on a touchscreen.

![Three rival superbikes on the City Night starting grid](docs/city-night.jpg)

For offline play, download [index.html](index.html) and open the saved file in a WebGL 2 browser. It includes all artwork, fonts, game code and synthesized sound. The local file and the live site have separate browser saves.

## Riding the highways

The bike starts at 108 km/h. The clock and traffic start on your first riding input. Follow the blue diamonds through traffic to earn points. The first collision ends the ride. Select Restart ride or press R after a crash to start again from zero.

The pause and results screens show the three highest scores in this browser. Both crashes and completed 5 km rides qualify. Pausing or abandoning a ride does not submit a score. Each highway tracks its own fastest finish. The top three points scores are shared across highways. If browser storage is unavailable, the leaderboard lasts until you close or reload the page.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Accelerate | W or ↑ | Gas |
| Brake | S or ↓ | Brake |
| Steer | A and D or ← and → | Left and right arrows |
| Boost | Hold Space or Shift | Hold Nitro |
| Open the garage | G | Garage icon beside the score |
| Race setup | F | Race mode, the position display or Race on the pause and results screens |
| Choose a highway | H | Maps beneath the logo or in the pause and results menus |
| Pause or resume | P or Escape | Pause or Resume |
| Toggle sound | M | Speaker |
| Restart after a crash | R | Restart ride |

Hold to steer freely, then release to straighten up. The bike follows the highway's curves. You control lateral position and can pass on either side or ride through a gap between lanes. Watch for brake lights and amber turn signals. Yellow chevrons mark a vehicle you are approaching quickly and turn red as the gap closes. The rumble strip slows the bike.

## Engine audio

Each bike has a synthesized engine with its own firing pattern. The R-16 uses an inline four, the Viper a 270-degree twin, the Comet a triple and the Phantom an uneven-firing V4. Engine speed follows the selected gear. Throttle, braking and nitro change the exhaust and intake sounds. Each diamond plays a soft chime that rises in pitch with the combo multiplier. Overtakes and speed gates stay silent. Countdown and finish sounds remain enabled when audio is on.

## Race mode

Press **F** or select **Race mode** to race the Viper, Comet and Phantom. Choose any unlocked highway and a rival difficulty. You can unlock a highway in this screen at the usual map price. Entry on an owned map is free.

| Rival difficulty | First-place diamond points |
| --- | ---: |
| Rookie | 150 |
| Pro | 300 |
| Elite | 500 |

Hold the throttle during the three-second countdown for a rolling start. Your position and the gap to the lead or the closest challenger appear on the left. Colored dots on the distance bar track the other riders. They steer through traffic and use nitro. Bikes can pass each other without contact. Crashing into traffic ends your race.

Cross the 5 km line first to bank the bonus alongside the diamond points you collect. The top three scores use pickup and combo points only. Crashes and lower finishes keep your pickups. Press **R** to retry after the finish or a crash. Open race setup and choose **Solo ride** to return to a solo run.

## Highway maps

Open **Maps** to preview the highways. Choose **Unlock & select** to spend diamond points from the same balance used for bikes and upgrades. Each highway is 5 km. Switching during a ride starts over at the new highway and keeps the points you collected. Go back to return to the pause menu without switching. Your unlocked maps and last selection are saved in this browser when storage is available.

| Highway | Difficulty | Cost | Speed gates (km/h) | Riding conditions |
| --- | --- | ---: | --- | --- |
| Sunset Coast | Easy | Free | 160 / 210 / 250 | Wide shoulders and gentle curves |
| Desert | Medium | 300 | 175 / 225 / 260 | Slow freight trucks on canyon straights |
| City Night | Hard | 650 | 180 / 230 / 265 | Dense traffic and frequent lane changes |
| Mountains | Expert | 1,000 | 195 / 245 / 280 | Narrow shoulders, sharp bends, tunnels and a lake crossing |

## Scoring and nitro

- Diamonds start at 10 points. Pass close to traffic at 100 km/h or more while moving at least 14.4 km/h faster than the vehicle. The first close pass doubles your next diamonds. Each additional close pass within three seconds raises the multiplier, up to 5×. The timer restarts on every qualifying pass.
- Hold Space, Shift or the Nitro button for extra acceleration up to your bike’s nitro speed. The bike accelerates automatically while you hold Nitro. Braking cuts the boost. A standard full tank lasts three seconds. Diamonds and close passes replenish it.
- Three speed gates mark the route. Cross them at or above the displayed speed to refill the tank. Missing a target lets you keep riding.

## Garage

Press G or tap the garage icon beside the score. Select any model to preview it from the front, side or rear. Choose **Unlock & equip** to spend diamond points and ride it immediately. You can switch between owned bikes for free, even while paused.

| Bike | Style | Top speed | Nitro | Diamond points |
| --- | --- | ---: | ---: | ---: |
| R-16 | Supersport | 281 km/h | 338 km/h | Free |
| Viper | Streetfighter | 300 km/h | 353 km/h | 250 |
| Comet | Endurance racer | 320 km/h | 374 km/h | 650 |
| Phantom | Hyperbike | 342 km/h | 396 km/h | 1,200 |

Your garage balance starts with a one-time credit for the sum of your existing top three scores. New diamond points, including combo bonuses, go straight into your balance and survive crashes and restarts. Spending leaves the leaderboard and paint unlocks unchanged. The balance, owned bikes and equipped model are saved in this browser when local storage is available.

Select a paint swatch and drag the bike or use the left and right arrow keys to rotate it. Racing Red and Arctic Blue are available immediately. Score 100 points in one ride for Volt Green, 300 for Ultraviolet or 750 for Apex Gold. Unlocks use your best saved score, even if you crashed. Select Equip paint to save the color for the bike, helmet and leathers.

### Upgrades

Select an owned bike, open **Upgrades**, and choose a part to compare its current and next performance. The yellow purchase button spends the displayed diamond points on that bike. Each part has three levels, costing 60, 120 and 200 points in order.

| Part | Change per level |
| --- | --- |
| Speed | Adds 8 km/h to both normal and boosted top speed |
| Acceleration | Adds 1 m/s² of launch acceleration, reducing the time to 100 km/h |
| Brakes | Adds 2 m/s² of braking force per unit mass, shortening the stop from 100 km/h |
| Nitro | Adds 0.5 seconds to a full tank, up to 4.5 seconds |

Upgrades stay with the selected bike. Upgrading another owned bike keeps your current bike equipped. Upgrades to the active bike apply when you return to the road, even if the ride was paused.

## Development

Use Node.js 22 or later with npm. From the repository root, run

```sh
npm ci
npm run build
npm test
```

Open the generated `index.html` to play. Edit the files in `src/` and rerun `npm run build` before testing browser changes or committing the standalone file. The lockfile records the dependency versions. Development was tested with Node.js 24.13.0 and npm 11.6.2.

### Tools and source files

| Tool | Role |
| --- | --- |
| Three.js and WebGL 2 | Render bikes, traffic, highways, scenery and the garage in `src/view.js` and related modules. |
| JavaScript and the Node.js test runner | Simulate handling, collisions, AI rivals and scoring in `src/ride.js` and `src/race.js`. Test the simulation in `tests/*.test.js`. |
| Web Audio API | Generate the engine sounds in `src/engine.js` and other audio in `src/main.js`. |
| HTML, CSS and browser storage | Define the interface in `src/page.html` and `src/ui.css`. Save high scores and garage progress locally. |
| esbuild and Fontsource | Bundle JavaScript, artwork, Barlow, Barlow Condensed and Russo One into the game with `build.mjs`. |
| Playwright and Chromium | Test controls, gameplay, audio, layouts, purchases and saved progress. |
| Prettier | Format source and test files with `npm run format`. |
| Git, GitHub CLI and ChatGPT Sites | Manage the source repository and publish the standalone game. |

### Checks

- `npm test` runs the physics and traffic tests.
- `npx playwright install chromium` installs the browser used in the visual checks.
- `npm run test:audio` renders all four engines in Chromium and checks the keyboard controls, diamond chime and muted pickups. The WAV previews are in `test-results`.
- `npm run test:race` checks race setup, the countdown, pause, crashes, retries, solo rides and payouts in Chromium.
- `npm run test:maps` checks map purchases, saved progress, layouts, pause, crash and switching.
- `npm run test:route` builds the game, advances a test ride across each highway and checks touch, pause, finish, restart and sound controls.
- `npm run test:garage` checks paint previews, unlocks, saved paint selection and nitro.
- `npm run test:upgrades` checks upgrade previews, purchases, saved levels and desktop and phone layouts.
- `npm run test:fleet` checks purchases, model previews, persistence and phone layouts.
- `npm run test:bike` checks the R-16 garage views and captures desktop and mobile previews.
- `npm run preview` captures the desktop and mobile layouts and a keyboard ride in Chromium. Screenshots go to `test-results`.

Models and road scenery are built from geometry in Three.js. The [coast panorama](assets/coast.png) was created with built-in image generation using the [art prompt](assets/art-direction.md). Three.js and font licenses are included at the end of the standalone HTML file.

### Publishing

The live game is hosted on ChatGPT Sites. To host a separate copy, build the game and serve the root `index.html` as a static file. No server application, database or API keys are required. Pushing to GitHub does not update the live game.
