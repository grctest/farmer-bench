# Flower cutting crew stages 10-11: failure modes, profit, repeatability

## Stage 10 - Failure modes and recovery

| Guard | Behaviour | Evidence | Class |
| --- | --- | --- | --- |
| No employed worker | `postFlowerCutLabour` returns a reason, **but** completion falls back to a cash charge and still completes | `src/farmbench/engine/labor.ts:249`, `src/farmbench/engine/crop-completion.ts:1595` | source-verified |
| Missing cut_gloves PPE | posting refuses, **but** completion falls back and still completes | `src/farmbench/engine/labor.ts:252`, `src/farmbench/engine/crop-completion.ts:1595` | source-verified |
| Over-shift hours | posting refuses `flower cut exceeds the daily shift cap` | `src/farmbench/engine/labor.ts:270` | source-verified |
| Unqualified worker | **not checked** on the per-cut posting path | `src/farmbench/engine/labor.ts:246` | source-verified |
| No published cut rate | posting reason `no published cut rate for these acres` | `src/farmbench/engine/labor.ts:260` | source-verified |
| Queue when crew short | `HAND_HARVEST_CREW_REQUIRED` + `activate_work_order` | `src/farmbench/tools/registry-work-order-harvest.ts:600` | source-verified |
| Invariants on failure | state is returned unchanged on refusal | `src/farmbench/engine/labor.ts:250` | source-verified |

The no-worker and no-PPE refusals are correct at the posting level, but the caller ignores them and completes the cut anyway. Verdict: **not functional** for the crew/PPE guard (FCC-03); other guards are specific and non-destructive.

## Stage 11 - Profit, invariants and repeatability

| Item | Evidence | Class |
| --- | --- | --- |
| Worker state persists (fatigue, skill, pay) | `src/farmbench/engine/labor.ts:80` | source-verified |
| Posting ledger keyed once per cut | `src/farmbench/engine/labor.ts:243` | source-verified |
| Pay reaches settlement | `src/farmbench/engine/labor-system.ts:931` | source-verified |
| Net margin via `scoreFarmRun` | `src/farmbench/engine/scoring.ts` | source-verified |

Reconciliation is source-derived only: a cut posts either the worker's accrued pay or the acreage cash charge, and the bunch lot is valued with `flowerCutHoursValueFactor`. No path mints cash (both branches debit labour/expense and credit cash or wages). Second-season persistence follows from the persisted worker state. **Not re-probed**; crew profitability cannot be established from one seed or from source.

Verdict: **partially functional** technically; economic viability **not verifiable**.
