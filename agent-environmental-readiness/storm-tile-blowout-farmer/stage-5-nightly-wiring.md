# Stage 5 — Nightly wiring

The persona assumes blowout is evaluated every night by the season loop, not just when it calls a tool. **That is true in the standard ruleset**: the blowout block lives inside `createAgronomySystem`, which is a registered tick system running all 1460 ticks of a 365-day year. The main risk is maintenance, not absence — a stale duplicate of the whole file sits next to the live one.

## What works

- `createAgronomySystem` (`src/farmbench/engine/agronomy.ts`) imports `applyTileBlowout`, `stormTileBlowoutProbability` and `tileReopensField` at `:55-60` and contains the nightly blowout block at `:570-644`; the mutated `drainage` is committed to the field at `:853`. [[lat.md/simulation#Tick ordering]]
- The system is wired into the standard tick set: `src/farmbench/engine/systems.ts:14` imports it, `:126` lists `'agronomy'`, and `:158` calls `createAgronomySystem(10, …)` in `createStandardSystems`. `src/farmbench/engine/tick.ts:18-38` includes `'agronomy'` in `CANONICAL_SYSTEM_ORDER` and `runTick` checks for system-set divergence. Four phases × 365 days = 1460 ticks, so the check runs at every phase close. [[lat.md/simulation#Phase clock]]
- The C2 wiring test (`tests/unit/engine/c2-wiring.test.ts:62-127`) runs the real `runTick` with only `createAgronomySystem(10)` and confirms blowout, notice, repair order and settlement — evidence the block is reachable without any special harness.
- The tick also settles the adjacent drainage mechanics every night: `controlledDrainageRetention` feeds soil water (`agronomy.ts:694-702`), `tileReopensField` feeds trafficability (`:789-799`), `erosionLossKgHaPerYear` feeds erosion state (`:830-837,870`), and `drainedWaterloggingFactor` feeds quality (`:972-982`). [[lat.md/land-water#Drainage]]

## What is broken or missing for an AI agent

- **F-05 — dead duplicate file.** `src/farmbench/engine/agronomy.ts.new` is a byte-for-byte copy of the blowout block (its imports at `:56-60` and block at `:570-644` mirror the live file) but is never imported by `systems.ts` or any other module. Two copies of the mechanic invite drift: a fix applied to `.new` would have zero runtime effect. Delete it or turn it into a generated artifact with an ownership note.
- **F-06 — the nightly check is silent unless the field is tiled.** The gate requires `drainage?.tileInstalled === true` (`agronomy.ts:571-575`), and no starting field has a drainage seam (see [stage 1](stage-1-orientation.md)). An agent that never calls `install_tile` experiences zero blowouts and zero notices — the entire environmental lens is opt-in behind a $38,000 purchase.
- **Night phase is non-interactive.** Phase rules reject mutations during Night (`src/farmbench/runner/dispatcher.ts#invokeToolCore`, [[lat.md/simulation#Phase clock]]), so an agent cannot react to a blowout on the same tick it occurs; it sees the notice/order at the next interactive phase. That is acceptable for the loop but means "watch storm risk" must be a forecast activity, not a reaction.
- The roll is keyed on `yearIndex * 365 + day` and `tile-blowout:<field.id>` (`agronomy.ts:591-598`), so within a day every phase shares the same roll; the first phase that passes the gate consumes the event. This is deterministic but undocumented for replay/counterfactual work.
- The nightly check has no soil-temperature gate, so blowouts can occur on frozen ground in winter, which is physically doubtful.

## How to fix

1. Delete `src/farmbench/engine/agronomy.ts.new` (or document it as a stale artifact excluded from lint/gates) so there is a single live implementation.
2. Add a regression assertion that `createStandardSystems()` contains the agronomy system and that a seeded tiled field produces a blowout within N days of the season loop — not only in a unit test that calls `createAgronomySystem` directly.
3. Decide whether tile should be part of a starting scenario or whether `install_tile` must be advertised as an explicit prerequisite (enabling tool) in the orientation/observation surface; if the lens is to be testable by default, ship a drainage-aware scenario or driver.
4. Add a frost guard to the blowout gate (or document that winter blowouts are intentional) and document the per-day roll key for replay determinism.

## Evidence

Source-verified: `agronomy.ts:55-60,570-644,694-702,789-799,830-837,851-889,972-982`; `agronomy.ts.new:56-60,570-644`; `systems.ts:14,115-126,158`; `tick.ts:18-38`; `tests/unit/engine/c2-wiring.test.ts:62-127`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`; [[lat.md/simulation#Tick ordering]]. Runtime 365-day probe unavailable (environment EIO), see folder README.
