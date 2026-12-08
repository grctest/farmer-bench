# Verification

Fixed setup: seed **42**, current ruleset (`realism_v1` per docs), opening scenario **standard diversified farm**, horizon **365 days**. Runtime: **not re-probed**.

## Verified

- The four intercrop tools are registered exactly once in `intercroppingToolEntries` (`src/farmbench/tools/registry/intercropping.ts:22-193`).
- `plant_intercrop` mutates `field.intercrop`, charges seed cost and adds forage (`src/farmbench/engine/intercropping.ts:161-213`).
- `graze_cover_crop` mutates grazing records, soil N, forage, herd feed reserve/value and manure (`src/farmbench/engine/intercropping.ts:254-429`).
- `terminate_intercrop` is reachable directly on a companion field and banks profile N/residue (`src/farmbench/tools/registry/intercropping.ts:97-129`; `src/farmbench/engine/intercropping.ts:432-480`). The prompt note `C-60-1` was not reproduced.
- `intercropFactor` is applied in the live agronomy quality product (`src/farmbench/engine/agronomy.ts:1764`).
- Feed reserve value is included in NAV (`src/farmbench/engine/scoring.ts:565-573`).
- `manureHandlingEconomics` has a `manage_livestock` read caller, not a Night settlement caller (`src/farmbench/tools/livestock/registry-livestock.ts:3075`).
- `allocateSequentialShares` is a deprecated alias; the current authority is `allocateProportionalShares` (`src/farmbench/engine/livestock-reserves.ts:513`, `545-548`).

## Not verified

- No dispatcher call was made, so no tool path is claimed runtime-probed.
- No 365-day run, no repeat-cycle run, no year-boundary run, no profitability result.
- The generated fallback schema for `plant_intercrop` could not be fully read without the lat CLI; `companionId` schema parity is therefore not re-probed. The handler reads both `companionId` and `companion_id`.

## Search queries used

Scoped to `src/farmbench` and `lat.md` with include filters:

- `terminate_intercrop|createTerminateWorkOrder|terminate_cover`
- `intercropFactor|createAgronomySystem|coverCropNitrogenCredit|applyCropNutrientUptake|cerealRyeImmobilizationPenaltyLbAc`
- `coverGrazingPaddock|coverGrazingHistory`
- `feedReserveValueCents|feedReserveKg|manureKg|allocateSequentialShares|reserveCoverageDays|advanceHerdForTick`
- `manureHandlingEconomics\(`
- `intercropAlerts\(|cover_ready|salesAlertEnablingTool|fieldDecisionProjection|noticeEnablingTool`

## Evidence summary

| Claim | Class | Source |
| --- | --- | --- |
| Area-inflated feed/manure credit | source-verified | `src/farmbench/engine/intercropping.ts:337-340`, `349`, `397-408` |
| Feed value in NAV | source-verified | `src/farmbench/engine/scoring.ts:565-573` |
| No cover regrowth during rest | source-verified | `src/farmbench/engine/intercropping.ts:243-249`; `src/farmbench/engine/grazing.ts:190-195` |
| Termination zeroes shared forage | source-verified | `src/farmbench/engine/intercropping.ts:461-473` |
| Direct termination reachable | source-verified | `src/farmbench/tools/registry/intercropping.ts:103-125` |
| Status alert count only | source-verified | `src/farmbench/tools/registry/intercropping.ts:188` |

## Finding counts

Critical 1, High 0, Medium 4, Low 3.

Enhancement pass: Critical 1, High 0, Medium 4, Low 4 (NEW-01 added).

## Enhancement pass

Re-verified against current `src/farmbench` (no dispatcher probe, no `bun test`, no lat CLI):

- `src/farmbench/engine/intercropping.ts` in full: profiles `42-84`, constants `90-102`, `plantIntercrop` `161-213`, `coverPaddockFor` `215-252`, `grazeCoverCrop` `254-429`, `terminateIntercrop` `431-480`, `coverTerminationReady` `482-496`, `intercropFactor` `498-512`, `intercropAlerts` `514-568`.
- `src/farmbench/engine/grazing.ts`: `paddockGrowthKgHa` `173-196`, `grazePaddock` `243-308` (water share `261-267`), `restPaddockGrowth` `322-359`, `checkRotation` `449-486`.
- `src/farmbench/tools/registry/intercropping.ts`: tool entries `22-193`, terminate branch `95-130`, status filter `146-188`.
- `src/farmbench/engine/scoring.ts:559-577` (feed reserve in NAV); `src/farmbench/engine/observe-views.ts:2044-2062` (cover-mix view), `3411` (alerts merge); `src/farmbench/engine/livestock-reserves.ts:64` (nominal feed value 30 cents/kg); `lat.md/crops.md:103` (documented first-60-days competition and per-head-day constants).

Dispositions: IC-60-1 through IC-60-8 all Confirmed (IC-60-2's fix improved), NEW-01 New (status omits cover-mix-only stands). Counts: confirmed 8, corrected 0, invalidated 0, new 1.

Could not re-verify: runtime grazing value, herd consumption after the mint, whether a second graze is possible in a real run, and the generated fallback schema parity. All claims above are source-verified; none are runtime-probed.
