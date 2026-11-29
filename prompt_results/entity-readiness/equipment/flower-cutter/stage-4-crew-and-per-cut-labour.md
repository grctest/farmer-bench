# Stage 4 — Crew operability, qualification and per-cut labour

**Entity:** `flower_cutter` · **Verdict: Partial (FC-03)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Cut binds crew with hours/cash | `scheduler/capacity.ts:101-114` (4/12/48000¢; 3/8/32000¢) | source-verified | Effective | PASS |
| No crew → `QUEUED`, no grade/cash | `registry-work-order-harvest.ts#handHarvestCrewCovers` | source-verified | Recoverable | PASS |
| Worker-skill wage hours per cut | `labor.ts#workerSkillFactor`, `#fatigueGainForHours`, `#settleWorkerPay` | source-verified | Effective | FAIL (FC-03) |
| Specialty maps flower cut to crew role | `index.ts#SPECIALTY_FOR_OPERATION:235-255` | source-verified | Reachable | FAIL (FC-01) |

**Full trace:** `start_work_order` → crew capacity gate → Night → wage posting. **Gates:** Effective PARTIAL. **Findings:** FC-03 (Medium), FC-01 (High).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
