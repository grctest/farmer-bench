# Stage 2 — Capability and compatibility

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `refuel`, `get_water_status`, `manage_water_ops` | source-verified |
| Handler | `machinery.ts#machineFuelBurnL:1280`; `water-operations.ts#waterSystemStatus:201` | source-verified |
| Engine mutation | tank litres debited from persisted tank | source-verified |
| Observation | supply/freeze from persisted state | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Burn draws only persisted tank, blocks caller-free litres | `machinery.ts:1280` | source-verified | Effective | PASS |
| Water status reports real supply/freeze | `water-operations.ts:201,217` | source-verified | Effective | PASS |
| Cross-use rejected by live gate | `registry/water-operations.ts`, `machinery-logistics.ts` | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
