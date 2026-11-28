# Stage 2 — Capability and compatibility

**Entity:** `corn_header_8row` · **Verdict: Mostly functional** (CH-02, CH-06)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `configure_machine` (`headerId`, `machineId`); `harvest_field` | source-verified |
| Handler | `machinery-configure.ts#invoke` at `:229`; `registry-work-order-activation.ts:1442` | source-verified |
| Engine mutation | `machinery.ts#checkMachineConfigure:701`, `#headerCoversCrop:797`, `HEADER_SWITCH_HOURS:636,777` | source-verified |
| Capacity consumers | `scheduler/machine-capability.ts:83,415,741`; `registry-work-orders.ts:740` | source-verified |
| Observation / invariant | `observe.ts#buildObservation:2377`; `invariants.ts` via `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Combine + header accepted; non-combine refused | `machinery.ts:701-794` | source-verified | Executed | PASS |
| Corn/corn_early/sorghum/sunflower in scope; small grains out | `equipment.json:820`; `machinery.ts:797-802` | source-verified | Effective | PASS |
| ~1 h switch charged | `machinery.ts:636,777` | source-verified | Executed | PASS |
| Wrong header not silently corrected | `checkMachineConfigure` rejection; explicit mismatch override | source-verified | Executed | PASS |
| Width reaches capacity; speed from constant | `registry-work-orders.ts:728-740` | source-verified | Effective | PARTIAL (CH-02) |
| `corn_early` does not widen cover to soybeans | `machinery.ts:797` literal includes | source-verified | Effective | PASS (CH-06 doc) |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable/Settled PASS · Repeatable PARTIAL.

**Findings:** CH-02 (Low), CH-06 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
