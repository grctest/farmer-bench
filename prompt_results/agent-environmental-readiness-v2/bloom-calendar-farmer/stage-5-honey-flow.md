# Stage 5 — Honey flow (bloom-calendar)

**Status: working.** Bloom bonus and calendar state translate into measurable daily honey gain.

## Design intent

`lat.md/livestock.md#Apiary` says bloom nectar is graded by `bloomBonusForField` over a cut window; prompt §3.5 asks whether `apiaryBloomActive` and the bloom bonus translate into daily honey gain.

## What works

- In the daily tick, `bloomMultiplier = bonus.nectarMultiplier × (apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR)` and `blooming = bonus.blooming` (`src/farmbench/engine/bees.ts:934-937`).
- `nectarFlow` uses `daily_nectar_flow_kg × placementFactor × bloomMultiplier × (1-sitingHazard) × water.nectarFactor / 4` during the nectar season (`bees.ts:952-962`), and `updateColony` applies the forage-weather multiplier (`bees.ts:949-974`).
- `honeyFloralPurityPct` derives from bloom state (`blooming ? 92 : bloomActive ? 88 : 80`) in `bees-winter-storage.ts:115-116`, so bloom alignment also influences grade and cash, not just volume.

## What is broken / missing

- As in stage 3, the bloom/calendar multiplier is applied only for seam-linked colonies; the other placed colonies get `bloomMultiplier = 1` regardless of calendar (`bees.ts:913-938`).
- `bloomMultiplier` can be `1.25` (bonus) while `forageIndex` uses `blooming` as a binary; the two interact multiplicatively but are not surfaced together to the agent.

## How to fix

Apply the calendar factor to all placed colonies and publish the effective `bloomMultiplier` and forage index in `Observation.apiary` for planning.
