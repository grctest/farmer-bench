# Stage 2 — Cut timing

`harvest_field` (`*`) on a mature, trafficable field; humidity/calibrated dry-down, moisture-coupled loss, soybean shatter, delay, grade, harvested lot.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | harvest entry in `fieldWorkToolEntries` |
| Reachable | pass | mature stand + trafficability gate |
| Executed | pass | `moistureCoupledHarvestLossPct` (`crop-completion-harvest.ts:579`), `soybeanShatterBushelsPerAcre` (`:597`) |
| Effective | pass | calibrated dry-down `calibratedDrydownRatePctPerDay` (`calibrated-weather.ts:513`) |
| Observable/recoverable | pass | field status predicted moisture/work windows |
| Settled/durable | pass | `harvestToInventory` creates the lot with moisture/grade |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: `harvest_field`.
- Registration/availability: one entry.
- Handler: `createHarvestWorkOrder` → `applyCropWorkOrderCompletion`.
- Engine mutation: lot creation, quantity/moisture/grade.
- Scheduler/Night caller: agronomy maturity.
- Persisted state/invariants: one lot id, integer quantity, moisture, grade.
- Observation/alert: harvest moisture and `safeStorageMoisturePct` (`crop-completion-harvest.ts:1504`).
- Ledger/NAV: lot value.
- Source symbols: `moistureCoupledHarvestLossPct` `harvest-moisture.ts`; `harvestGrade`/`moistureDiscountCents`/`harvestToInventory` `engine/harvest.ts`.
- Evidence class: source-verified.

Weather is engine truth: harvest uses the seeded weather path, not caller settings.

Verdict: **Fully functional** (source-verified).
