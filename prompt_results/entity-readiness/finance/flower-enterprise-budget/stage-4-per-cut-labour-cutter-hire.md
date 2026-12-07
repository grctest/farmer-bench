# Stage 4 - Per-cut labour and cutter hire

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Hours per acre | `FLOWER_CUT_HOURS_PER_ACRE['cut_flowers'] = 12` | `engine/labor.ts:19` | source-verified |
| Hour calculation | `min(24, acres * rate)` | `engine/labor.ts:193-197` | source-verified |
| Cut labour posting | `postFlowerCutLabour` requires employed worker + cut-glove PPE, posts hours/pay once per `${crop}:${year}:${cut}` | `engine/labor.ts:233-314` | source-verified |
| Idempotency | existing posting returned unchanged | `engine/labor.ts:243-245` | source-verified |
| Shift cap | operator daily cap enforced | `engine/labor.ts:262-271` | source-verified |
| Budget labour | sums `flowerCutLabour.postings.payCents` per crop/year | `engine/flower-enterprise.ts:606-620` | source-verified |
| Cutter machine | flower-cutter equipment capability | `catalog/data/equipment.json:766-767` | source-verified |
| Machine hire/lease | `leaseMachineCostCents` / amortised `buyMachine` | `engine/equipment-acquisition.ts` | source-verified |
| Enterprise budget | counts cut labour but **no cutter hire/machine cost** | `flower-enterprise.ts:629` | source-verified |

## Trace

Each cut books hours and wages through `updateWorkerDay` and records a per-cut posting; the budget reads those postings, so per-cut labour is live. Cutter hire is a real equipment cost but is not attributed to the flower budget. Most importantly, `flowerCutHoursForAcres` caps every cut at 24 hours regardless of acreage (`labor.ts:196`): a 10-acre cut (120 h at 12 h/ac) is booked as 24 h, undercounting labour by 80%. The shift cap is enforced for one worker, but there is no multi-worker scaling to cover the acres.

## Verdict

**Partially functional.** Per-cut labour posts and reaches the budget; the acreage cap undercounts it and cutter hire is excluded (findings FBE-04/FBE-01).
