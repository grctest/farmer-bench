# Stage 6 — Wear, service and breakdown

**Entity:** `grain_header_20ft` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `service_machine` / `get_machinery_status` (`tools/registry/machinery.ts`); condition in observation | source-verified |
| Handler / Night caller | `machinery-system.ts:373-421` applies wear and hazard each active order/Night | source-verified |
| Engine mutation | `machinery.ts#applyMachineWear:232`, `#breakdownHazard:266`, `#machineGrounded:578`, `#machineFuelBurnL:1280`, `#withRecomputedResale:453` | source-verified |
| Capacity removal | `scheduler/capacity.ts:149,216,257`, `scheduler/index.ts:1437` skip grounded machines | source-verified |
| Observation | `observe-alerts.ts` machine condition/deadline notices; `observe.ts#buildObservation:2377` | source-verified |
| Invariant / ledger | `assertStateInvariants` (`tick.ts:103`); service cost via `ledger.ts#postLedgerEntry:141` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Wear from actual hours/acres | `machinery.ts:232`; `machinery-system.ts:400,421` | source-verified | Effective | PASS |
| Hazard consults condition | `machinery.ts:266`; `machinery-system.ts:373` | source-verified | Effective | PASS |
| Grounded machine removed from capacity | `scheduler/capacity.ts` + `index.ts:1437` | source-verified | Executed | PASS |
| Fuel burn reflects combine+header load | `machinery.ts:1280`; `machinery-system.ts:352,745` | source-verified | Effective | PASS |
| Condition + imminent-service alert observable | `observe-alerts.ts`, `observe-views.ts` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
