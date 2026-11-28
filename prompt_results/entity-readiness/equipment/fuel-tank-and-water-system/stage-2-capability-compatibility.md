# Stage 2 — Capability and compatibility

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `refuel`, `manage_water_ops`, `get_water_status`, machine work orders | source-verified |
| Handler | `machinery-logistics.ts#scheduleFuelDelivery:762,888`; `water-operations.ts#waterSystemStatus:201` | source-verified |
| Engine mutation | `machinery.ts#machineFuelBurnL:1280`, `#refuelTank:496`; `livestock-reserves.ts#waterFreezeFraction:100` | source-verified |
| Cross-use gates | refuel handler only accepts diesel into tank; water actions only supply stock | source-verified |
| Observation / invariant | `observe.ts:2377`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Burn draws only from persisted tank | `machinery.ts:1280`; `machinery-system.ts:352,745` | source-verified | Effective | PASS |
| No caller-supplied free fuel | refuel handler reads state tank + quote | source-verified | Reachable | PASS |
| Water status reports supply + freeze | `water-operations.ts:201` | source-verified | Observable | PARTIAL (FW-02) |
| Delivery into owning 2000 L tank | `scheduleFuelDelivery:888` refuel cap | source-verified | Executed | PASS |
| Water cannot fuel / tank cannot water | action gates in handlers | source-verified | Reachable | PASS |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** FW-02 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
