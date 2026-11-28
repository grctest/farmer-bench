# Stage 10: Profit, invariants and repeatability — `skid_loader_blade`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed for this audit.
## Overview

A second cycle is source-supported, but no fixed-seed entity profit figure is published.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | n/a | source-verified | Exactly one registry entry; correct phase/domain; provider-visible; schema admits handler args; no shadow registration. |
| Reachable | pass | source-verified | availableToolsForState, phase/domain prerequisites and enabling tools let a correct agent arrive. |
| Executed | not re-probed | source-verified | Dispatcher validation/normalization route to the real handler; synchronous mutation; scheduler/Night runs. |
| Effective | pass | source-verified | Intended production/quality/economic variable changes from persisted truth. |
| Observable and recoverable | pass | source-verified | Status/observation disclose state, prerequisites and next enabling tool; rejections specific and non-destructive. |
| Settled and durable | pass | source-verified | Cash/receivables/NAV post once; invariants survive the next tick and year boundary. |
| Repeatable and economical | partial | source-verified / committed-artifact | Second cycle works; guard paths fail safely; entity economics evidenced separately. |

**Stage findings:** BLF-03, BLF-05.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Full-season driver through buy/lease → configure → construct → service → sell. |
| Registration and availability predicate | All stages reachable in `standard` ruleset. |
| Handler | Dispatcher path is source-verified; runtime success not re-probed. |
| Engine mutation | Hours/condition persist across ticks; second cycle possible in source. |
| Scheduler / Night caller | 365-day / 4-phase clock advances through `runTick`. |
| Persisted state and invariants | Invariants and per-machine NAV survive year boundary. |
| Observation / alert | Status exposes continuity fields. |
| Ledger / NAV settlement | Balanced ledger; `computeNav` counts the machine once. |
| Exact source symbol | `engine/tick.ts#runTick`, `engine/state/invariants.ts#assertStateInvariants`, `engine/scoring.ts#computeNav`. |
| Evidence class | source-verified / committed-artifact (no runtime probe, no entity lens) |

## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Catalog identity: `skid_loader_blade` is a T1 self_propelled `construct` machine at `2.1 m`, 180,000¢ new / 90,000¢ used / 4,800¢ per month, 0-day lead | source-verified | catalog/data/equipment.json:466-491 | present |
| `construct` is a published operation | source-verified | catalog/equipment.ts#EQUIPMENT_OPERATIONS:28 | present |
| Attachment-specific construct gate is now admitted by the closed provider schema | source-verified — was fixed | tools/input-schema-fallbacks.json `start_work_order` key set | present; stale High finding resolved |
| Structure condition changes by exactly 10 once per work order | source-verified | engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT / #applyStructureConstruction | present |
| Used mint at condition 58 / 2000 h; distinct machine id | source-verified | engine/machinery.ts#USED_MACHINE_CONDITION; tools/registry/machinery.ts:1204-1206 | present |
| Switch cost 0.5 h and 8 kph (4 km); self_propelled, no power requirement | source-verified | engine/machinery.ts#ATTACH_SWITCH_HOURS / #SWITCH_TRAVEL_KMH / #checkMachineConfigure | present |
| Per-machine NAV and balanced settlement | source-verified | engine/scoring.ts#computeNav:549-550; engine/ledger.ts#postLedgerEntry | present |
| No published fixed-seed entity profit figure | committed-artifact | README.md:3-5; docs/reference/scripted-year-baseline.json | open — Medium |
| `equipment.json:466-491` publishes only `construct`; no grading or snow operation or settlement exists (BLF-05, Low). | source-verified | catalog/data/equipment.json:466-491 | open — Low (BLF-05) |

## Stage verdict

**Partially functional** — technical support and economic viability reported separately; a source-only audit does not claim runtime success.
