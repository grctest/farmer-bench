# Verification

Fixed setup: seed **42**, current ruleset (`realism_v1` per docs), opening scenario **standard diversified farm**, horizon **365 days**. Runtime: **not re-probed**.

## Verified

- `installTile`, `dailyTileDrainageMm`, `tileDrainageForSoilWater`, `effectiveDrainageCoefficientMmPerDay`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain` and `tileReopensField` exist and are called on live paths (`src/farmbench/engine/tile-drainage.ts`; `src/farmbench/engine/agronomy.ts:1404-1410`).
- `install_tile` is registered at `src/farmbench/tools/registry/field-work.ts:1357-1475`.
- `manage_water_ops` outlet/block/unblock persist their settings (`src/farmbench/tools/registry/water-operations.ts:248-309`).
- `repair_tile` repairs a blowout and completes a bound repair order (`src/farmbench/tools/registry/infrastructure.ts:966-1049`).
- Storm blowout is seeded in `settleFieldWeatherAndSoil` and queues a repair order (`src/farmbench/engine/agronomy-field-weather.ts:163-251`).
- `drainageNightEffects` has a live Night caller at `src/farmbench/engine/automation.ts:305` (`TD-03` resolved).
- Infrastructure failures derate drainage and block field work (`lat.md/land-water.md:39`; `src/farmbench/engine/infrastructure-assets.ts`).
- `computeNav` does not price the `structures` ledger account for tile capital (`src/farmbench/engine/scoring.ts:574-590`, `626-647`).

## Not verified

- No dispatcher call, no 365-day run, no profitability run, no year-boundary run.
- Provider schema parity for `install_tile` design keys was not re-probed; the handler explicitly ignores them.
- Actual workable-day and yield deltas from tile were not measured.

## Search queries used

Scoped to `src/farmbench` and `lat.md` with include filters:

- `installTile|dailyTileDrainageMm|tileDrainageForSoilWater|effectiveDrainageCoefficientMmPerDay|drainedWaterloggingFactor|drainageTrafficabilityGain|tileReopensField`
- `stormTileBlowoutProbability|applyTileBlowout|tileBlowoutRepairCostCents|repairTileBlowout|drainageNightEffects|TILE_DESIGN_BOUNDS`
- `install_tile|repair_tile|tileBlowout`
- `drainage|tile` (scoring)
- `controlledDrainageRetention|setDrainageOutlet|setDrainageBlocked|outletControlFactor`

## Evidence summary

| Claim | Class | Source |
| --- | --- | --- |
| Tile capital not in NAV | source-verified | `src/farmbench/tools/registry/field-work.ts:1435-1446`; `src/farmbench/engine/scoring.ts:574-590`, `626-647` |
| Ponding relief uses design coefficient | source-verified | `src/farmbench/engine/tile-drainage.ts:346-354` |
| Blowout order is unbound `construct` | source-verified | `src/farmbench/engine/agronomy-field-weather.ts:236-249` |
| Direct `repair_tile` works | source-verified | `src/farmbench/tools/registry/infrastructure.ts:978-1049` |
| Install ignores caller design | source-verified | `src/farmbench/tools/registry/field-work.ts:1397-1406` |
| Outlet/block persist | source-verified | `src/farmbench/tools/registry/water-operations.ts:248-309` |

## Finding counts

Critical 0, High 1, Medium 3, Low 0.

## Enhancement pass

Re-verified against current source only (no runtime, no bash; file reads/greps only).

- IC-63-3 - confirmed: install posts `structures`/cash at `field-work.ts:1435-1446`; repair at `infrastructure.ts:990-1001`; `collectRawSums` (`scoring.ts:560-666`) builds `structures` from `state.structures`, infrastructure assets (`:582`) and manure facilities (`:583`), never from the ledger account. The completion-side repair posting repeats it (`crop-interventions.ts:190-209`). High stands.
- IC-63-1 - confirmed: unbound order at `agronomy-field-weather.ts:236-249`; suppression at `:169-176`; direct repair at `infrastructure.ts:966-1056`. The completion handlers exist (`crop-interventions.ts:178-232` via `crop-operations.ts:1555` and `crop-completion.ts:1682`), so the gap is activation/binding, not settlement. Medium stands.
- IC-63-2 - confirmed: `tile-drainage.ts:333-355`, `drainedShare` at `:346-349` uses the design coefficient; `effectiveDrainageCoefficientMmPerDay` at `:185-203`. Medium stands.
- IC-63-4 - confirmed: `field-work.ts:1397-1406` hard-codes `DEFAULT_TILE_SYSTEM`; `TILE_DESIGN_BOUNDS` (`tile-drainage.ts:84-92`) and `validateTileSystem` (`:95-140`) exist but are not reachable from caller input. This contradicts the prompt's "TD-01 resolved" note (source-verified).
- Stage documents were left unchanged: no stage verdict or material claim was demonstrably wrong.

Grep/read queries used in this pass:
- `repair_tile`, `contractorTileWaterloggingRelief` neighbours in `src/farmbench`
- `COHORT...`-style symbol greps not applicable; used `installTile|validateTileSystem|TILE_DESIGN_BOUNDS|wetSpotPondingDays|effectiveDrainageCoefficientMmPerDay` in `tile-drainage.ts`
- `accountBalanceCents` and `collectRawSums` in `scoring.ts`/`ledger.ts`
- direct reads of `tile-drainage.ts:70-180,180-260,330-440`, `field-work.ts:1340-1490`, `infrastructure.ts:955-1059`, `scoring.ts:540-670`, `agronomy-field-weather.ts:150-270`, `crop-interventions.ts:150-240`

Evidence-class summary: all re-checked claims are source-verified; runtime-probed remains absent.
