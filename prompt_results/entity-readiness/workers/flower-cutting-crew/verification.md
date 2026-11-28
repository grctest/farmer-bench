# Verification ledger — flower cutting crew

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. Workers are working capacity only. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `WORKER_SPECIALTIES` has a flower-cutting specialty | source-verified (absent) | `workforce.ts:29-34` — only milker/stockperson/machine_operator/spray_hand (F-02) |
| `stemCutRate` / cut-rate symbol exists | source-verified (absent) | repository-wide search returned none (F-01) |
| `WORK_ORDER_OPERATIONS` has a cut operation | source-verified (absent) | `scheduler/work-orders.ts:16-45` (F-02) |
| `SPECIALTY_FOR_OPERATION` maps a cut | source-verified (absent) | `scheduler/index.ts:234-254`; `harvest`→`machine_operator` only (F-02) |
| `flower_cutter` exists | source-verified | `catalog/data/equipment.json:741` — implement crop scope, not a worker specialty |
| Flower cut books per-cut hours | source-verified (absent) | `crop-completion.ts:1339-1365`; only generic 2 h/phase-tick at `labor-system.ts:746,882-893` (F-01) |
| Owner labour costed at Night | source-verified (absent) | `labor-system.ts:839` passes `ownerLaborCostCents(0)` (F-03) |
| Fatigue/overtime/recovery live | source-verified | `labor.ts:104,141,289`; `labor-system.ts:868,897,1024` |
| PPE/heat/filings live but generic | source-verified | `labour-compliance.ts:132-152,234,342,441`; `safety-system.ts:7,73` (F-05) |
| No-show/reliability live | source-verified | `task-assignments.ts:409,422` |
| Flower cut work orders observable | source-verified (absent cut-specific duty) | `task-assignments.ts:55-130`; `workforce.ts#setStandingDuty:296` (F-04) |
| Flower crop cut windows/grade persisted | source-verified | `flower-contract.ts`; `crop-completion.ts:1250-1429` |
| Correct hiring authority | source-verified | `engine/labour-management.ts` (British spelling) |
| Fixed-seed 365-day crew path succeeds | not re-probed | no operator authorization |
| Prior design notes | committed-artifact | dated evidence only |

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical** (stale report lead). No file outside this output folder was modified.
