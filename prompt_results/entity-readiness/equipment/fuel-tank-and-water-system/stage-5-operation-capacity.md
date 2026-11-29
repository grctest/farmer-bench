# Stage 5 — Operation and capacity

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `refuel`, `schedule_fuel_delivery` (`machinery-logistics.ts:888`) | source-verified |
| Handler | `scheduleFuelDelivery:888`, callers `:762,1019`, `nextMorning:833` | source-verified |
| Engine mutation | dated activation, tank cap 2000 L | source-verified |
| Idempotency | one delivery claim per scheduled id | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Integer litres debited from tank | `machinery.ts#machineFuelBurnL:1280` | source-verified | Executed | PASS |
| Refusal at 5 L reserve | `machinery.ts:1232` | source-verified | Effective | PASS |
| Dated next-morning queue, not instant mint | `machinery-logistics.ts:888,905,980` | source-verified | Executed | PASS |
| Rejected operation leaves levels/cash unchanged | early returns before ledger | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** None. FW-01 (stale "symbol absent") resolved.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
