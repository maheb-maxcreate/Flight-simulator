# Skyline Flight 3.0

Original browser-based flight simulator with streamed real-world scenery, geographic runway layouts and interactive cockpit systems. Hosted on GitHub Pages. Run locally with `python3 -m http.server`.

## Controls

- **0** increases throttle, **9** decreases throttle. Hold for continuous adjustment.
- **E** starts the engine (battery and fuel pump must be on); **I** cuts engine.
- Arrow keys or WASD: elevator and ailerons. **Q/Z**: left/right rudder.
- **B**: parking brake, **Space**: wheel brakes, **F/Shift+F**: flaps, **G**: gear, **X**: spoilers.
- **O**: autopilot, **N**: GPS navigation, **T/Y**: pitch trim, **V**: camera, **M**: mouse yoke, **P**: pause.
- Click the interactive cockpit switch row for systems and use the Controls tab for all bindings.

## Features and sources

- Real aerial imagery in the contiguous United States from USGS ImageryOnly, with Sentinel-2 cloudless 2016 imagery elsewhere. Imagery is streamed on demand with a bounded cache, and procedural scenery is used when unavailable.
- Actual runway endpoints, dimensions and designators for 28 airports from the public-domain OurAirports runway dataset. Map projection is azimuthal equidistant around departure. Airport terminal footprints and taxiway centerlines are fetched from OpenStreetMap where available, with approximate building heights and surfaces.
- Bare-earth terrain heights are streamed using Mapzen Terrarium tiles; estimated terrain is used when unavailable.
- Three original aircraft, six standard training scenarios and three emergency/instrument scenarios; interactive cockpit electrical, fuel, engine, navigation and additional systems.
- Flight physics and simulated ATC, ILS-like approach guidance, analog/glass instruments, external 3D aircraft view and mouse yoke.

Map services and data available from U.S. Geological Survey, National Geospatial Program. Satellite imagery: [Sentinel-2 cloudless](https://s2maps.eu/) by [EOX IT Services GmbH](https://maps.eox.at/) (Contains modified Copernicus Sentinel data 2016), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Imagery is projected, shaded and textured in the game. Terrain: [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) ([source attributions](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)). Runways: [OurAirports](https://ourairports.com/data/), public domain. Airport layout features: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Retrieved airport features are displayed directly in the browser and not bundled in the repository.

Run `node tests/simulation.cjs` for the flight-model and geospatial regression tests.

This is an entertainment simulator, not a certified flight-training device. Imagery is not live, resolution varies, buildings aren't photogrammetric, airport geometry and terrain may be incomplete, aircraft systems and physics remain simplified, and red runway lighting is a deliberate game design choice. Never use it for actual aviation or navigation.
