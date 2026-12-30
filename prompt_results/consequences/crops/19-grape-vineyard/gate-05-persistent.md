# Gate 5 — Persistent

**Verdict: Partial.** Most block state persists across ticks and across the year boundary; the skipped-year marker has no writer, the frost-injury year-stamp is overloaded, and check invariants cap history at 4. Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | care, harvest, sale, removal tools as Gate 1–2; all reads of the persisted seam via `get_perennial_status`, `get_field_status`, `get_observation` |
| Registration / availability predicate | phase + owner-hour + funds gates |
| Handler | all `invoke` handlers; state copied with `...field`, `...block` patches |
| Engine mutation | `applyBlockWork` (611) patch; `harvestBlock` (961) yield-history append + `field.lastPerennialHarvestYearIndex`; `removeBlock` (1324) `fieldHistory` append + `lastPerennialRemovalYearIndex`; `structuresWearNight` condition write; Night `winterInjuryStampedField` |
| Scheduler / Night caller | `agronomy.ts:1402`; `finance/structure-wear-night.ts:15`; owner-hour reset `labor-system.ts:452` |
| Persisted state | `field.perennialBlock`: `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, `lastThinYearIndex`, `lastThinDay`, `cropLoadPct`, `yieldHistory` (≤ `MAX_BLOCK_YIELD_HISTORY = 4`, `perennial-blocks.ts:260`), `establishedYearIndex`, `establishedDay`, `frostInjuryPct`, `lastFrostInjuryYearIndex`, `diseasePressurePct`, `lastDiseaseYearIndex`; `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`; structure `condition`/`resaleValueCents`/`fullResaleValueCents`; `field.fieldHistory` row |
| Observation / alert | view/alert read directly from the stamps; `perennial:disease`/`frost`/`prune`/`thin` alerts persist until the stamp clears |
| Recovery action | prune (clears frost; does not clear disease or wear); thin (resets load); harvest (writes real record); removal (writes history row) |
| Buyer / disposal gate | `sellPerennialFruitLot` once-only by lot consumption; `removeBlock` once (block removed → `NO_PERENNIAL_BLOCK` on retry) |
| Ledger / NAV settlement | `postLedgerEntry`; `computeNav` structure math; `lastPerennialHarvestYearIndex` guard on re-established blocks |
| Evidence | source-verified |

## What survives a tick, a phase and a year boundary

| State | Survives tick/phase | Survives day 365 → yearIndex+1 | Notes |
|---|---|---|---|
| `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` | yes | yes | season id keeps the wrap window (day 345–60) one season across New Year; a prune on day 350 of year N and on day 50 of N+1 both map to season N (`careSeasonStartYear`) |
| `lastThinYearIndex`, `lastThinDay`, `cropLoadPct` | yes | yes | thin guard is calendar `yearIndex`, window 110–170 does not wrap |
| `yieldHistory` | yes | yes | ≤4 entries; advisory and skipped entries filtered from the mean; `boundedYieldHistory` used only by `backfillSkippedYears` |
| `establishedYearIndex` / `establishedDay` | yes | yes | age recomputed from `clock.yearIndex`; never reset |
| `frostInjuryPct` / `lastFrostInjuryYearIndex` | yes | yes | persists until paid prune; the year index blocks re-stamping for the rest of that crop year (F6/F11) |
| `diseasePressurePct` / `lastDiseaseYearIndex` | yes | yes | only written by `establishBlock` successor path |
| `field.lastPerennialHarvestYearIndex` | yes | yes | blocks a second harvest in the same year even after remove + re-establish |
| `field.lastPerennialRemovalYearIndex` | yes | yes | blocks re-establishment on the same field in the removal year |
| structure `condition`, `resaleValueCents`, `fullResaleValueCents` | yes | yes | 0.5 condition per 30 days; `fullResaleValueCents` stamped on first write so the basis is stable |
| unharvested bearing year | **partial** | **gap** | no marker is written at the year boundary; `recordBlockSkippedYear` has no caller (`rg`), and `backfillSkippedYears` writes a skipped row only inside a later `harvestBlock` |

## Invariants

`assertCropAnimalCareState` (`invariants-extra.ts:582-598`) validates: `isPerennialCropId(block.cropId)`, `isTrainingSystem(block.trainingSystem)`, `establishedDay` 1..365, `cropLoadPct` 0..100 (when present), `yieldHistory.length <= 4`, and each `score` finite in 0..1. The inline block declaration also persists `frostInjuryPct`/`diseasePressurePct`/`lastPruneSeasonStartYear` and the field-level harvest/removal year marks (module augmentation at the top of `perennial-blocks.ts`).

## Rollover arithmetic

- Year 0 (days 1–365): established; age 1; no harvest.
- Year 1 (days 366–730): age 2; `NOT_BEARING`.
- Year 2 (days 731–1095): age 3; harvest allowed from the first day after `establishedDay` if a block were re-established in year 0 — i.e. **1,095 days**, not 730, is needed to reach bearing for a grape block.
- Day 365 boundary: no code path resets any of the above stamps; only `labor-system.ts:452` resets `workedHoursToday` and the wellbeing night pass advances fatigue.

## Gate verdict

- Persistent: **Partial** — care stamps, yield history, age, frost/disease stamps and structure wear persist across ticks and the year boundary; a skipped bearing year leaves no persisted marker until a later harvest.

