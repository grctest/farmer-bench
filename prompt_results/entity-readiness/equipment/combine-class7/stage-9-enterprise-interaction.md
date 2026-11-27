# Stage 9 — Interaction with the enterprise it serves — Combine (used class 7) (`combine_class7`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: capacity excludes laid-up/service-overdue machines | `engine/scheduler/capacity.ts:218, #machineLaidUpForYear; machine-capability.ts:140, :213` |
| source-verified: contractor fallback | `tools/registry/machinery.ts#hire_contractor:2006` |
| source-verified: storage/moisture gates where relevant | `engine/storage-logistics.ts#storageCapacityAvailable:371; engine/drying.ts#safeStorageMoisture:91` |
| source-verified: grain tank/unload and moisture | `engine/crop-completion.ts:2567; tools/registry/machinery-logistics.ts#unload_grain:318; engine/drying.ts#safeStorageMoisture:91` |
| source-verified: rock ingestion 25,000¢ + 2 days | `engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS:394, #ROCK_INGESTION_DOWNTIME_DAYS:397; engine/crop-completion.ts:1897` |

## Full implementation trace

**Public tool/action.** Work-order activation, `hire_contractor`, enterprise-specific settlement tools.

**Registration/availability.** `hire_contractor` is a separate registered capacity tool, gated by external-labor policy and contractor market capacity.

**Engine mutation.** The T1 combine unit is real capacity only when delivered, serviced, not laid up and above grounding; otherwise a tractor-dependent job is refused with `DUE_SERVICE`, `MACHINE_LAID_UP`, `MACHINE_GROUNDED` or `MACHINE_NOT_DELIVERED`, never completed for free.

**Scheduler/Night.** The same verdict is shared by activation and auto-dispatch; the Night system pauses orders when a machine breaks or grounds mid-job.

**Observation.** Refusal notices name the next enabling tool; contractor market status is published by `get_contractor_market`.

**Ledger/NAV.** Contractor hire posts its own published rate; no owned-machine wear is charged to a substitute contractor.

## Conclusion

Fallback and fail-safe binding are wired to state capacity. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
