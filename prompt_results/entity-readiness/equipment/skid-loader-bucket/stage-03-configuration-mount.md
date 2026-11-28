# Stage 3: Configuration and mount — `skid_loader_bucket`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed for this audit.
## Overview

Configuration binds the attachment with published switch time and travel and is distinct from the base loader.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | Exactly one registry entry; correct phase/domain; provider-visible; schema admits handler args; no shadow registration. |
| Reachable | partial | source-verified | availableToolsForState, phase/domain prerequisites and enabling tools let a correct agent arrive. |
| Executed | pass | source-verified | Dispatcher validation/normalization route to the real handler; synchronous mutation; scheduler/Night runs. |
| Effective | pass | source-verified | Intended production/quality/economic variable changes from persisted truth. |
| Observable and recoverable | partial | source-verified | Status/observation disclose state, prerequisites and next enabling tool; rejections specific and non-destructive. |
| Settled and durable | pass | source-verified | Cash/receivables/NAV post once; invariants survive the next tick and year boundary. |
| Repeatable and economical | partial | source-verified | Second cycle works; guard paths fail safely; entity economics evidenced separately. |

**Stage findings:** SLB-02.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | `configure_machine` with `machineId`, `attachmentId`, optional `operation`. |
| Registration and availability predicate | `registry/machinery-configure.ts` entry; single-capability attachments require `operation` or a live bound order. |
| Handler | `machinery.ts#checkMachineConfigure` validates attachment/capability and returns `switchHours`/`switchKm`. |
| Engine mutation | Persists `attachmentId`, `configure`, `switchHours`, `switchKm`; `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (=> 4 km). |
| Scheduler / Night caller | Work-order activation reads the configured attachment. |
| Persisted state and invariants | `machine.attachmentId ?? machine.configure?.attachmentId`; self_propelled mount needs no power stamp. |
| Observation / alert | Status discloses configured attachment and switch cost. |
| Ledger / NAV settlement | Configuration time is a capacity cost, not a cash leg. |
| Exact source symbol | `engine/machinery.ts#checkMachineConfigure`; `tools/registry/machinery-configure.ts:147-165`. |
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
| Configure-before-bind refused without an explicit operation | source-verified | tools/registry/machinery-configure.ts:147-165 | open — Medium |

## Stage verdict

**Partially functional** — technical support and economic viability reported separately; a source-only audit does not claim runtime success.
