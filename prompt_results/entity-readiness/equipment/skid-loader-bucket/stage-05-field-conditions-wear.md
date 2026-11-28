# Stage 5: Field conditions and wear — `skid_loader_bucket`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed for this audit.
## Overview

Published wear/grounded/fuel factors apply to the attachment's own machine state.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | Exactly one registry entry; correct phase/domain; provider-visible; schema admits handler args; no shadow registration. |
| Reachable | pass | source-verified | availableToolsForState, phase/domain prerequisites and enabling tools let a correct agent arrive. |
| Executed | pass | source-verified | Dispatcher validation/normalization route to the real handler; synchronous mutation; scheduler/Night runs. |
| Effective | pass | source-verified | Intended production/quality/economic variable changes from persisted truth. |
| Observable and recoverable | partial | source-verified | Status/observation disclose state, prerequisites and next enabling tool; rejections specific and non-destructive. |
| Settled and durable | pass | source-verified | Cash/receivables/NAV post once; invariants survive the next tick and year boundary. |
| Repeatable and economical | partial | source-verified | Second cycle works; guard paths fail safely; entity economics evidenced separately. |

**Stage findings:** SLB-04.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Work-order execution and `refuel_machine`; no caller-supplied wear or burn rate. |
| Registration and availability predicate | Grounded and empty-tank gates precede execution. |
| Handler | `machinery-system.ts#createMachinerySystem` per-tick fleet pass. |
| Engine mutation | `machinery.ts#applyMachineWear` with `#weatherWearMultiplier`, `#machineGrounded`, `GROUNDED_CONDITION`. |
| Scheduler / Night caller | Night wear pass; fuel debited against the bound machine record. |
| Persisted state and invariants | Catalog `fuel_l_per_hour`/`fuel_capacity_l` are null; `loaderFuelStamp` stamps a 70 L default; burn falls back to `FALLBACK_BURN_L_PER_H.loader = 5`. |
| Observation / alert | Status reports `pumpRateLPerHour: null`, hiding the effective fallback (finding SLB-04/BLF-04/FRK-04). |
| Ledger / NAV settlement | Fuel cost from published bands; no caller price. |
| Exact source symbol | `engine/machinery.ts#applyMachineWear`, `engine/machinery-system.ts#createMachinerySystem`, `tools/registry/machinery.ts#loaderFuelStamp`. |
| Evidence class | source-verified |

## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Catalog identity: `skid_loader_bucket` is a T1 self_propelled `construct` machine at `1.8 m`, 150,000¢ new / 75,000¢ used / 4,000¢ per month, 0-day lead | source-verified | catalog/data/equipment.json:439-464 | present |
| `construct` is a published operation | source-verified | catalog/equipment.ts#EQUIPMENT_OPERATIONS:28 | present |
| Attachment-specific construct gate is now admitted by the closed provider schema | source-verified — was fixed | tools/input-schema-fallbacks.json `start_work_order` key set | present; stale High finding resolved |
| Structure condition changes by exactly 10 once per work order | source-verified | engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT / #applyStructureConstruction | present |
| Used mint at condition 58 / 2000 h; distinct machine id | source-verified | engine/machinery.ts#USED_MACHINE_CONDITION; tools/registry/machinery.ts:1204-1206 | present |
| Switch cost 0.5 h and 8 kph (4 km); self_propelled, no power requirement | source-verified | engine/machinery.ts#ATTACH_SWITCH_HOURS / #SWITCH_TRAVEL_KMH / #checkMachineConfigure | present |
| Per-machine NAV and balanced settlement | source-verified | engine/scoring.ts#computeNav:549-550; engine/ledger.ts#postLedgerEntry | present |
| Catalog burn/capacity null; 70 L default stamp and 5 L/h fallback; status shows null rate | source-verified | tools/registry/machinery.ts#loaderFuelStamp:159-174; engine/machinery-system.ts:101-107,844-847 | open — Low |

## Stage verdict

**Partially functional** — technical support and economic viability reported separately; a source-only audit does not claim runtime success.
