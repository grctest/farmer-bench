# Stage 5 — Operation and capacity

**Entity:** `corn_header_8row` · **Verdict: Functional** (speed via constant — CH-02)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `harvest_field` (operator/machine/header binding) | source-verified |
| Handler / binding | `registry-work-order-harvest.ts:219-404`; `registry-work-order-activation.ts:1442`; `scheduler/machine-capability.ts` | source-verified |
| Queue / activation | `scheduler/index.ts`, `capacity.ts:149,216,257` | source-verified |
| Capacity | `registry-work-orders.ts:728-740` (catalog width 6.1 m; constant speed fallback) | source-verified |
| Switch cost | `machinery.ts:777` | source-verified |
| Test weight / accounting | crop handling profile `test_weight_lb_per_bu` (`grain-handling.ts:59`); integer bushels in `crop-completion.ts` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts#postLedgerEntry:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Qualified operator + configured combine bound | `machine-capability.ts`, `capacity.ts` | source-verified | Executed | PASS |
| Busy resources queue with activation path | `scheduler/index.ts` | source-verified | Executed | PASS |
| Switch hour consumed | `machinery.ts:777` | source-verified | Effective | PASS |
| Integer bushels; 56 lb/bu where required | `crop-completion.ts`; grain-handling profile | source-verified | Settled | PASS |
| Idempotent completion; rejected order rolls back | harvest handler stamps | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** none unique (CH-02 carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
