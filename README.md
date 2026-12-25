# Skyline Flight 2.0

An original browser flight simulator. The live game is hosted on GitHub Pages. For local development, run `python3 -m http.server` in the project directory and open the local server in a WebGL-capable browser.

## Features

- Hardware-accelerated WebGL rendering with procedural terrain, atmospheric clouds, real perspective, shaded airport geometry, terminal buildings, airport vehicles, trees and original 3D aircraft.
- Analog instruments in the trainer and electronic primary flight and navigation displays in the turboprop and jet.
- 28 airport city pairs, three aircraft profiles, nine interactive training and emergency scenarios.
- Keyboard and mouse flight controls; throttle, trim, rudder, flaps, gear, brakes, lights, spoilers, autopilot and GPS navigation.
- Air-density approximation, true airspeed, angle of attack, induced drag, bank-related load, wind and gust effects.
- Localizer and glideslope deviation, simulated ATC messages, red runway lights, weather presets, cruise acceleration, engine audio and touchdown evaluation.
- A compatibility canvas renderer for browsers without WebGL.

## Testing

Run `node tests/simulation.cjs` to check the flight model, takeoff, autopilot altitude, landing, city routing, emergency scenarios and ATC.

For a first takeoff, release the parking brake (B), increase throttle (Home), and pitch up with Down Arrow once the aircraft reaches rotation speed. Controls and tutorials are within the game.

This is a game, not a certified simulator. Flight dynamics remain simplified; airport coordinates are approximate, routes are direct and scenery is generated rather than satellite imagery or surveyed terrain. ATC and approach guidance are simulated and not based on published charts. All runway lights are red by design, which is not representative of real-world runway lighting standards. Do not use it for actual aviation training or navigation.
