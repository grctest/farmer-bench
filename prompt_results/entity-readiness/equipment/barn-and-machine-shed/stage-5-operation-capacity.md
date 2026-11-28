# Stage 5 — Operation and capacity

**Entity:** `barn` / `machine_shed` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `place_livestock`, `lay_up_machine`, `draw_machine_from_layup` | source-verified |
| Handler | `registry/housing.ts:326,332`; `registry/machinery-logistics.ts:1104,1349,1479` | source-verified |
| Engine mutation | `machinery-system.ts#coveredShedForNightLayUp:1564` (footprint cap); lay-up/return handlers clear stamps without minting condition | source-verified |
| Scheduler | `scheduler/capacity.ts:149,216,257` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Stocking refuses over capacity | `registry/housing.ts:326,332` | source-verified | Executed | PASS |
| Lay-up consumes shed space, idempotent | `machinery-system.ts:1564` | source-verified | Executed | PASS |
| Work-order binding required; queues when busy | `scheduler/capacity.ts`; `registry/machinery-logistics.ts` | source-verified | Executed | PASS |
| Lay-up removes machine from field availability | `scheduler/capacity.ts:149,216,257` | source-verified | Effective | PASS |
| Draw-out restores availability without minting condition | `registry/machinery-logistics.ts:1479` | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
