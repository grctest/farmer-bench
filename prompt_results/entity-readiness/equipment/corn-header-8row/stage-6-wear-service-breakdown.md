# Stage 6 — Wear, service and breakdown

**Entity:** `corn_header_8row` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `service_machine`, `get_machinery_status` | source-verified |
| Handler / Night | `machinery-system.ts:373-421` | source-verified |
| Engine mutation | `machinery.ts#applyMachineWear:232`, `#breakdownHazard:266`, `#machineGrounded:578`, `#machineFuelBurnL:1280`, `#withRecomputedResale:453` | source-verified |
| Capacity removal | `scheduler/capacity.ts:149,216,257`; `scheduler/index.ts:1437` | source-verified |
| Observation | `observe-alerts.ts` condition/deadline alerts; `observe.ts:2377` | source-verified |
| Ledger / invariant | `ledger.ts#postLedgerEntry:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Wear from hours/acres | `machinery.ts:232`; `machinery-system.ts:400,421` | source-verified | Effective | PASS |
| Hazard consults condition | `machinery.ts:266`; `machinery-system.ts:373` | source-verified | Effective | PASS |
| Grounded removed from capacity | `scheduler/capacity.ts`, `index.ts:1437` | source-verified | Executed | PASS |
| Fuel reflects combine+header load | `machinery.ts:1280`; `machinery-system.ts:352,745` | source-verified | Effective | PASS |
| Condition + imminent-service alert | `observe-alerts.ts` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
