# Passenger Gate Rush — NMB Studios

**Never Met Before.**

A vibrant 3D airport passenger-routing arcade game set in the **Luggage Rush** universe — built with Vite, React, TypeScript, and Three.js.

## Gameplay
Instead of sorting luggage on a conveyor belt, passengers walk automatically down a sunlit airport concourse toward the boarding check line. Each traveler's destination is shown right underneath them — direct them to the matching departure gate before they miss their flight!

### Features
- **Same NMB Studios Visual Universe as Luggage Rush:** Cohesive cel-shaded 3D cartoon graphics, bold dark-navy (`#1b1f3e`) ink outlines, zero-noise illustrated brushed steel, glossy airport tiles, 30 iconic 3D city landmarks, and 24 custom illustrated international passenger characters.
- **30 Iconic Airports across 5 Regional Terminals + Endless Concourse:** Smooth progression from 2 simultaneous gates up to 6 gates, faster walking pace, tighter arrival intervals, and Boss Shifts every 6th airport.
- **Passenger-Specific Mechanics:**
  - **Walking Flow + Front Check-Line Pause:** Travelers walk continuously down the concourse and pause briefly at the front boarding line before missing their flight.
  - **Late Boarding Passes:** Flyers who fumble for their boarding pass and reveal their destination late halfway down the concourse (or tap early to check!).
  - **Airline Crew:** Pilots & cabin crew walk straight through to the crew lounge — leave them untouched!
  - **VIP Travelers:** Gold-pass flyers with shorter patience who award **2× points**.
  - **Live Gate Departures:** Filling a gate's seats triggers **Boarding Complete**, launching the parked cartoon airliner off the tarmac with turbine SFX and rotating in a new flight on the Departures Board.
- **All-in-One Controls:** Tap any Gate sign, swipe a passenger left/right, tap a passenger to select/check early, or use keyboard hotkeys (`1–6`, `A`/`D`, `←`/`→`, `Shift` for Express Lane).
- **FEVER ×2 & Express Lane Power-Up:** Chain correct boardings to ignite golden terminal rails and charge Express Lane.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm run preview
```
