# Stage 5 — Operation and capacity

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `refuel`, machine work orders, `manage_water_ops` | source-verified |
| Handler | `machinery-logistics.ts#scheduleFuelDelivery:762,888,1019` | source-verified |
| Engine mutation | `machinery.ts#machineFuelBurnL:1280`, `#refuelTank:496`, `:1232` reserve; water consumption via `water-operations.ts` | source-verified |
| Idempotency / rollback | `uniqueNoticeId` for delivery + lot; duplicate claim guard | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Each burn debits integer litres from tank | `machinery.ts:1280`; `machinery-system.ts:352` | source-verified | Effective | PASS |
| Refusal at 5 L reserve | `machinery.ts:1232` | source-verified | Observable | PASS |
| Dated next-morning queue, not instant litres | `scheduleFuelDelivery:888` + `nextMorning:833` | source-verified | Executed | PASS |
| Delivery cannot be claimed twice | `uniqueNoticeId` + stamp | source-verified | Settled | PASS |
| Rejected op leaves levels/cash unchanged | handler rejection paths | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** none (FW-01 symbol-absence claim resolved).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
