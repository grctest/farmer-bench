# Stage 1 — Identity, catalog and acquisition

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `buy_structure` / status tools | source-verified |
| Engine state | `scenario.ts#STRUCTURES:111,119`; `storage-state.ts#StructureState` | source-verified |
| Engine mutation | structure acquisition debits cash/owner hours once | source-verified |
| Persisted state / invariants | `state.structures` entries with capacity, condition, resale | source-verified |
| Observation | `buildObservation` includes structures | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Distinct persisted assets, not aliases | `scenario.ts:111,119` | source-verified | Effective | PASS |
| Capacity 2000 L / condition 80 / 300000¢; one unit / 70 / 500000¢ | `scenario.ts:111,119` | source-verified | Exposed | PASS |
| Second acquisition cannot mint unpriced duplicate | structure id uniqueness + cash gate | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
