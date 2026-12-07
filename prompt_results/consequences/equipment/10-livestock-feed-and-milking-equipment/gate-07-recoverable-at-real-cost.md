# Gate 7 — Recoverable at real cost

Verdict: **Partially verified**.

| Recovery | Reachable | Cost | Symbol | Evidence |
|---|---|---|---|---|
| Repair machine | yes | quote | `repair_machine` (`tools/registry/machinery-repair.ts:47`) | source-verified |
| Calibrate | yes | tool | `calibrateToolEntry` (`tools/registry/machinery-logistics.ts`) | source-verified (symbol) |
| Health work | yes | vet cost | `HEALTH_TASKS` (`engine/herd-health-programme.ts`) | source-verified (symbol) |
| Tank dump/disposal | yes | loss | `tankDumpShare` (`engine/dairy-operations.ts`) | source-verified (symbol) |
| Dairy bootstrap | yes | path | `dairyBootstrapPath` (`:71`) | source-verified |

Cleanout/incident recovery (`consumeHerdIncidentTick`, `remove_manure`/`clean_incident`) was not traced end-to-end (not re-probed).
