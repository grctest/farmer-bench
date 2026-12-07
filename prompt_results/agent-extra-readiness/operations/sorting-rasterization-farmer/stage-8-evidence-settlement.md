# Stage 8: Evidence and settlement

Does the probe show sorting, preemption and both caps producing the documented behavior in real work-order state, or are the guarantees cosmetic?

**Verdict: Not verifiable at runtime; source-verified for structure.** No dispatcher probe was authorized and this audit did not use the bash tool, so no fixed-seed script was executed. Runtime is marked **not re-probed**.

| Trace field | Evidence |
|---|---|
| Tool/schema | n/a |
| Registration/availability | exported symbols are reachable from public barrels (`public/engine.ts`, `engine-operations.ts`) |
| Handler | n/a |
| Engine mutation | `advanceWorkOrder` writes `coverage.doneRuns`, `doneAcres`, `zoneProgress`, `progressPct` |
| Scheduler/Night caller | `createSchedulerSystem` advance loop (`scheduler/index.ts:775-1111`) |
| Persisted state/invariants | coverage persisted on the order and re-validated each advance |
| Observation/alert | cap reason is only in the effect stream; `doneRuns` not observed |
| Ledger/NAV | no direct ledger effect from masking |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Evidence class | source-verified; runtime not re-probed |

What source arithmetic proves:
- Sorting is deterministic and total.
- Preemption is wired and releases bindings.
- Rasterization is recomputed, not appended.
- Both caps change the encoding while leaving acres-exact progress unchanged.

What it cannot prove: that an actual 365-day run crosses 512 runs / 100,000 cells and that the agent observes the fallback note. The guarantees are not cosmetic (they mutate persisted state), but the end-to-end observation is unverified.
