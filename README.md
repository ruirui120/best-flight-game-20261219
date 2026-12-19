[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/ruirui120/best-flight-game-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/ruirui120/best-flight-game-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# Sunskip Air Post

Pilot a scarlet mail plane from the lighthouse at Gullrock Bay to the last lit runway in the Amethyst Keys. Catch the gold gates, put the mail on target and bring the plane home on one tank.

![A Sunskip courier banking past the lighthouse on the sunrise mail run](screenshots/1-cover.jpg)

## How to play

Serve the static `game/` directory locally. From the repository root, one option is `python3 -m http.server 8080 --bind 127.0.0.1 --directory game`. Open [the game](http://127.0.0.1:8080/) in desktop Chrome with WebGL 2 enabled. No build, package downloads or internet connection are needed.

1. Choose a route and press **Enter**. You start airborne with cruise power set.
2. Fly the white sight through the gold gate. The little gold diamond on the compass points toward your objective. Teal rings preview the turns ahead. Release the controls to level the wings.
3. On a mail leg, descend below the posted altitude. The camera tilts down and the impact sight accounts for your speed, climb and wind. Release when **DROP NOW** appears. Each pad gets one delivery.
4. After the last gate, line up with the lights on runway 36, heading 000°. Reduce power and aim for **65–80 kt**. Ease the nose up just above the runway to soften the touchdown. Press **L** on final to let glide assist fly the approach.

## Controls

| Action | Keyboard | Mouse |
| --- | --- | --- |
| Choose route | 1–3 or arrows | Click a route |
| Start | Enter | Click Fly Route |
| Climb or descend | W / S or ↑ / ↓ | Hold left and drag up or down |
| Bank and turn | A / D or ← / → | Hold left and drag sideways |
| Rudder | Q / E | |
| Raise or lower throttle | Shift / Ctrl or + / − | Wheel up or down |
| Airbrake | Hold B | |
| Release parcel | Space | Right-click or click Release |
| Toggle glide assist | L on final | Click Glide Assist |
| Pause or resume | P or Esc | Pause button or Resume |
| Pilot guide | H | Click Pilot Guide |
| Toggle sound | M | Sound button on title or pause screen |
| Retry or return to route select | R / T | Pause or end screen buttons |

## Features

| Route | Gates | Parcels | Release altitude | 750-point bonus |
| --- | ---: | ---: | ---: | --- |
| Gullrock Bay | 9 | 2 | ≤ 128 m | Deliver both mailbags |
| Cinder Reach | 10 | 2 | ≤ 105 m | Deliver both and land within 1 min 48 s |
| Amethyst Keys | 12 | 3 | ≤ 95 m | Deliver all three and score four bullseyes |

- Gate scores reward speed, accuracy and an unbroken streak. Pass through the inner quarter of a gate to replenish fuel. Hard turns and full power raise consumption. If a stall warning sounds, level out and add power.
- Touchdown scoring uses sink rate, speed, bank, heading and distance from the centerline. A manual landing carries a higher point ceiling and is required for an S grade. Your best score and grade for each route stay in this browser.
- The aircraft, islands, water, clouds, instruments and lettering are drawn with WebGL 2 and Canvas. Web Audio synthesizes the motor, wind, alerts and chimes after the first input.

## Reproducible views and packaging

The default seed is 7. Append `?seed=42` to vary the landscape and gusts. [shots.json](shots.json) pairs each JPEG with a fixed camera and game state. Omit the `shot` parameter for live play.

With Node 22.18 or newer, run the following from the repository root.

```sh
mkdir -p /tmp/flight-out
MAKEFUN_OUTPUT_DIR=/tmp/flight-out node main.ts
```

The entrypoint copies the game and four photos and writes `dossier.json` with the kit's unmodified library. Its default destination is `/output`.

[make.fun flight game bounty](https://make.fun/bounty/best-flight-game-20261219-1200)
