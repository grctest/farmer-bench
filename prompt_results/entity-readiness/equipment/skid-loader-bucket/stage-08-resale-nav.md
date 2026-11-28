# Stage 8: Resale and NAV — `skid_loader_bucket`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed for this audit.
## Overview

Sale, auction, lien gate and per-machine NAV settle the attachment once.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | Exactly one registry entry; correct phase/domain; provider-visible; schema admits handler args; no shadow registration. |
| Reachable | pass | source-verified | availableToolsForState, phase/domain prerequisites and enabling tools let a correct agent arrive. |
| Executed | pass | source-verified | Dispatcher validation/normalization route to the real handler; synchronous mutation; scheduler/Night runs. |
| Effective | pass | source-verified | Intended production/quality/economic variable changes from persisted truth. |
| Observable and recoverable | pass | source-verified | Status/observation disclose state, prerequisites and next enabling tool; rejections specific and non-destructive. |
| Settled and durable | pass | source-verified | Cash/receivables/NAV post once; invariants survive the next tick and year boundary. |
| Repeatable and economical | partial | source-verified | Second cycle works; guard paths fail safely; entity economics evidenced separately. |

**Stage findings:** none.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | `sell_machine` with `machineId`; auction/relist variants. |
| Registration and availability predicate | `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE` (`lender.ts:661-691`) gates every sale outlet. |
| Handler | `equipment-acquisition.ts#sellMachine`; `machinery.ts#resaleValueAtCondition`, `#auctionSettlement`. |
| Engine mutation | Removes exactly one machine; posts cash once; auction commission/transport/relist from published constants. |
| Scheduler / Night caller | Night auction settlement consumes persisted condition/hours. |
| Persisted state and invariants | Per-machine NAV `state.machinery.machines.reduce(...resaleValueCents)` (`scoring.ts:549-550`). |
| Observation / alert | Sale result discloses basis and fees. |
| Ledger / NAV settlement | Balanced post; asset removed once, proceeds counted once. |
| Exact source symbol | `engine/equipment-acquisition.ts#sellMachine`, `engine/scoring.ts#computeNav`, `engine/ledger.ts#postLedgerEntry`. |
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

## Stage verdict

**Functionally supported in source** — technical support and economic viability reported separately; a source-only audit does not claim runtime success.
