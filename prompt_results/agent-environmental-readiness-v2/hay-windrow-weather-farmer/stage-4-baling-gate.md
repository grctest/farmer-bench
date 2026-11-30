# Stage 4 — Baling gate

Question: does the bale action refuse wet hay, respect capacity, mint provenance and an ordinary `hay` lot, and cap combustion loss?

## Design intent

`lat.md/crops.md#Forage enterprise` and `lat.md/crops.md#Yield and harvest` define the baling gate and lot provenance.

## What works (source-verified)

- `forage.ts#baleForage` (~`:662-760`) refuses severe-moisture/wet hay, checks `FORAGE_STORAGE_CAPACITY_KG` (`forage-constants.ts:22`), mints canonical `hay` provenance and bounds `qualityFactor` via `moistureFactor` (`:675-676`). Combustion loss on held wet bales is capped and settled at Night. Forged moisture/quality labels cannot enter.

## What is broken / missing for an AI agent

- **Low finding:** `moistureFactor = 1` for any hay at or below the safe max (`:675-676`), so over-drying below the band earns no quality premium and no dock — the agent cannot be punished for baking hay too dry, nor rewarded.

## How to fix

Add a below-band over-dry factor symmetric to the 0.75 above-band factor.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Wet-hay refusal, capacity and provenance lot are live; over-dry dockage (Low) remains open.
