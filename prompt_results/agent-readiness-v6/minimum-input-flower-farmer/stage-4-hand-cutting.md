# Stage 4 — Hand cutting

**Verdict: partially functional.** Cut labour is posted per cut, but the lean farmer must still bring a machine/operator to the harvest and the cooler gate blocks it.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest_field` (`field_work`, M/A/E) | source-verified |
| Reachable | partial | requires a serviceable cooler for flower harvest (MI-1); requires a bound machine and operator | source-verified |
| Executed | pass | `applyCropWorkOrderCompletion` → `applyFlowerHarvestCompletion`; `postFlowerCutLabour` (`labor.ts`) | source-verified |
| Effective | pass | owner hours and per-cut wages posted once per crop-year-cut key (scope `field:zone`); fatigue accrues in `updateWorkerDay` | source-verified |
| Observable | pass | harvest summary, cut count, labour posting key | source-verified |
| Settled/durable | pass | labour/cash ledger line (MI-04 resolved), unique lot ids per cut | source-verified |

## Trace

- Engine: `createLaborSystem` (`labor-system.ts`), `dailyLaborCycle`, `runScheduler` (`scheduler/index.ts`), `applyCropWorkOrderCompletion` (`crop-completion.ts`), `postFlowerCutLabour` (`labor.ts`), `updateWorkerDay` (`labor.ts:171`).
- Persisted state: worker fatigue, pay accrual, cut counter, inventory lots.
- Ledger/NAV: wage liability and cash.
- Symbols: `flowerCutPostingKey`, `flowerCutHoursForAcres`.

## Notes

Hand cutting is priced by acre rate rather than machine hours, so the "hand" part is real. The blocker is that the flower harvest path still demands a cooler and a bound power unit before any cut settles.
