# Gate 5 — Persistent (potato)

Verdict: **Partial** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `store_root_crop`, `sell_spot`, `sign_marketing_contract`, `donate`, `start_work_order` (till) |
| Registration / availability predicate | phase-gated |
| Handler | field/storage/market/community handlers |
| Engine mutation | stand retention, plow flag, lot retention, contract retention, receivable retention |
| Scheduler/Night caller | `advancePhase` rolls year without clearing state; scheduler carry-over; finance Night |
| Persisted state | `field.cropStand` (with `plantingYear`), `field.plowRequiredNext`, `field.fieldHistory`, inventory lots with stored year/day, contracts, receivables, ledger |
| Observation/alert | `plowRequiredAlert`, `contractSettlement`, root-holding alerts, signed-contract deadlines |
| Recovery action | harvest, till, sale, donation |
| Buyer/disposal gate | strict contract gate / donation |
| Ledger/NAV settlement | carried in the same FarmState; NAV recomputed, not reset |
| Exact source symbol | `clock.ts#advancePhase` (99); `registry-work-order-planting.ts` (occupancy); `field-history.ts#plowObligationFromHistory` (802); `scheduler/carry-over.ts#plowObligationResumeDecision` (70); `crop-quality.ts#advanceStoredCropQuality` (stored ordinal) |
| Evidence class | source-verified |

## Survives day 365

- **Stand.** `advancePhase` only increments year/day/ticks. No code clears `cropStand` at year boundary; a mature potato stand blocks `plant_field` (`FIELD_OCCUPIED`/`ZONE_OCCUPIED`) until harvested (or, for an immature stand, killed to `failed`). `terminate_cover` refuses a healthy non-cover stand. [source-verified]
- **Plow obligation.** Harvest sets `plowRequiredNext` and the history marker `potato_plow_due`; a follower plant without a completed till is hard-refused (`PLOW_REQUIRED`) and a paused follower is held with `FIELD_NOT_TRAFFICABLE`. A till clears the flag. [source-verified `registry-work-order-planting.ts` lines 1466–1492, `field-history.ts`, `scheduler/carry-over.ts`]
- **Cellar/cure state.** Lots keep `storedYearIndex`/`storedDay`; elapsed time spans the rollover (`(yearIndex − storedYear) × 365 + day − storedDay`), so decay continues in year 2. [source-verified]
- **Sample lots, contracts, receivables.** Lot grade and the refusal reason persist on the lot; marketing contracts live in `market.contracts`; specialty contracts in `marketSalePaths`; deferred-pay receivables in the contract/ledger. No rollover reset was found. [source-verified]

## Does not survive as required

- **Unharvested carry-over marker.** `UNHARVESTED_HISTORY_MARKERS` lists only `pumpkin` and `dry_bean` (no potato), and the marker family cannot fire for any crop because no planting row is ever written: the only planting-row writer, `withPlantingHistoryQuality`, has no caller; history rows are written by harvest/termination only. `unharvestedCarryoverFitnessFactor` therefore always returns 1 in a normal run. [source-verified `field-history.ts` lines 663–777]
- A stand left unharvested keeps full growing-crop NAV (`growingCropValueCents` caps progress at 1 and only zeroes a `failed` stage); there is no in-ground rot/frost write-down and the stand never fails at `mature`. [source-verified `crop-valuation.ts#growingCropValueCents`, `crop-kill-gates.ts`]
