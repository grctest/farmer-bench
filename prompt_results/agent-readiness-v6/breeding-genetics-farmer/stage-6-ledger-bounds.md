# Stage 6 — Ledger bounds — breeding and genetics farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Bounds / durability | Evidence class |
|---|---|---|---|---|
| `get_genetics cursor=... limit=...` | `tools/livestock/registry-livestock-depth.ts#getGeneticsStatus` | `engine/livestock-cohorts.ts#appendGeneticsRecord/#GENETICS_LEDGER_CAP/#ensureIndividuals/#expressEpd` | cap, archival order, stable animal/parent IDs, offspring at birth, duplicate prevention, large-herd recording | source-verified |

## Complete trace

Record cap, stable IDs, offspring creation at birth, duplicate-record prevention and continued recording on large herds are source-supported. No stage-6 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
