# Stage 5 — Operation and capacity

**Entity:** greenhouse seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=scout/beneficials` (`greenhouse.ts:112,177`) | source-verified |
| Handler | `scoutGreenhouse:410`, `releaseGreenhouseBeneficials:454` | source-verified |
| Night advance | `advanceGreenhouseNight:313` via `labor-system.ts:698` | source-verified |
| Energy / water | `greenhouseEnergyFactorForDay:275+`; `water-operations.ts#waterSystemStatus:201` | source-verified |
| Work-order binding / ledger | `greenhouse.ts` paid handlers; `ledger.ts:141` | source-verified |
| Invariant | `invariants-extra.ts:1008`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Scouting/beneficials bind owner hours and are idempotent | `greenhouse.ts:112,177`; `scoutGreenhouse:410` | source-verified | Executed | PASS |
| Each night advances every active crop once | `labor-system.ts:698` | source-verified | Executed | PASS |
| Energy + water debited through ledger/water status | `greenhouseEnergyFactorForDay`; `water-operations.ts:201` | source-verified | Settled | PASS |
| Rejected action rolls back | handler rejection paths | source-verified | Recoverable | PASS |
| Capacity limits refuse unholdable transplant count | seam + work-order capacity gates | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
