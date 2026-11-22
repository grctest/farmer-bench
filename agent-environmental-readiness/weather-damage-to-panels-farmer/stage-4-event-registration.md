# Stage 4 — Event registration

Do extremes register as damaging events that touch structures? Events are genuinely rolled and staged on the public path, but the only structure-damaging branch is a **structure fire (an accident)**. Hail registers as an agronomy event; derecho and blizzard do not register at all; `winter_storm`/`cold_snap`/`trespass` advertise `structures` in `affected_systems` but have no damage code.

## What works

- `createEventSystem` (`src/farmbench/engine/events.ts:84-288`) is wired: `src/farmbench/engine/systems.ts:17,145-146` imports and pushes it when a catalog is present, `src/farmbench/engine/tick.ts:21` lists `events` in `CANONICAL_SYSTEM_ORDER`, and `src/farmbench/runner/dispatcher.ts:395` supplies `run.catalog.events`. Per-tick hazard uses `1 - (1 - annualProbability)^(1/1460)` (`events.ts:97-101`), scaled by `shockFrequencyMultiplierFor` (`run-config.ts:252-265`). [[lat.md/events-markets#Events]] [[lat.md/simulation#Tick ordering]]
- Triggered events become real `EventState` records (`events.ts:127-143`) and notices (`:227-245`), and the system returns a new state — not a notice-only no-op.
- **Fire path is fully settled.** For `eventId === 'fire'` it posts a balanced ledger debit `repairs` / credit `cash` priced by `eventLossCents` on a 120,000-cent exposure (`events.ts:148-170`), and decrements one deterministic `state.structures` entry by 25 condition per fire (`:186-198,218-226`). It also syncs `finance.cashCents` from the ledger (`:202-209`). Machine `breakdown` sets the first machine's `condition: 0` (`:181-185,211-217`).
- `stageForTick` / `isEventActive` / `scoreEventResponse` (`:342-419`) give a real watch→warning→onset→active→resolved lifecycle, and `buildObservation` surfaces active events as alerts (`observe.ts:881-892`).

## What is broken or missing for an AI agent

- **Only `fire` damages structures.** The structure-damage loop at `events.ts:186-226` is guarded by `if (event.eventId !== 'fire') continue;` (`:189`). The catalog's `hail` event (`events.json:41-48`) declares `affected_systems: ["agronomy"]` only, so the event system never touches a structure for hail. [[lat.md/events-markets#Events]]
- **No derecho/blizzard events exist.** `events.json` contains 26 ids; there is no `derecho` and no `blizzard` (the calibrated table's ids at `calibrated-weather.ts:234,296`). The `COMPOUND_DISASTER_CAMPAIGNS.derecho_recovery` step (`weather.ts:1005-1038`) is never read by `createEventSystem` — it is a dead campaign from this audit's perspective.
- **Structure-tagged events with no damage path.** `winter_storm` (`events.json:221-228`), `cold_snap` (`:167-174`) and `trespass` (`:239-246`) each list `structures` in `affected_systems`, and `KNOWN_EVENT_SYSTEMS` (`src/farmbench/catalog/events.ts:27-39`) accepts that tag, but `createEventSystem` has no branch for them. They register, emit notices, and change nothing structural — exactly the notice-only failure mode this audit looks for.
- **Damage is not linked to weather intensity.** The 25-condition fire hit is a fixed constant (`events.ts:196`), not derived from `CALIBRATED_EXTREMES` severity bands or swath intensity. No structure event uses `extremeSeverityMidpoint` (F-01).
- **Legacy duplicate.** `rollEvents` (`events.ts:59-81`) is a separate hazard roller with its own hard-coded `EVENT_CATALOG` (drought, frost, breakdown, price_spike — no fire/hail/derecho/blizzard). No caller was found in the traced src paths; it sits next to the live system and invites accidental use. [[lat.md/architecture#Module layers]]

## How to fix

1. Extend `createEventSystem`'s structure branch (`events.ts:186-226`) from `fire` to a set of `STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','winter_storm','cold_snap','derecho','blizzard','trespass']`, with per-id condition-loss bands sourced from `extremeSeverityMidpoint` and (for hail) the field's swath record from stage 3.
2. Add `derecho` and `blizzard` entries to `src/farmbench/catalog/data/events/events.json` with probabilities/behaviors wired to `CALIBRATED_EXTREMES` (F-01), and have `createEventSystem` read `COMPOUND_DISASTER_CAMPAIGNS` or retire that dead table.
3. Target structures through `EnergySite.fieldId` (diversified-enterprises.ts:94-105) rather than `candidates[clock.day % candidates.length]` (`events.ts:192`), so a field-local hail/derecho hits the panels on that field.
4. Add `enablingTool: 'repair_structure'` and the target `structureId` to the event alert/notice so an agent can respond (stage 1).
5. Delete `rollEvents` and its private `EVENT_CATALOG` (`events.ts:43-81`) if no external caller exists, so there is one live event roller.

## Evidence

Source-verified: `events.ts:43-81,84-288,342-419`; `events.json:41-48,59-66,167-174,221-228,239-246,248-251`; `catalog/events.ts:27-39,45-75`; `systems.ts:17,145-146`; `tick.ts:21`; `dispatcher.ts:395`; `weather.ts:1005-1038`; `observe.ts:881-892`. Runtime probe unavailable (environment EIO), see folder README.
