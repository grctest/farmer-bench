# Stage 7 - Profit and repeatability

Whether an irrigated year pays for rights, pumping, service, frost protection, winterisation and avoided stress loss; second irrigation cycle; terminal water/ledger/NAV/invariants. Evidence **source-verified**; no run executed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Cost capture | Right purchase, pumping energy, pivot service, frost arms and winterisation each post balanced ledger entries with cash checks | `water.ts:366-391,460+`; `water-rights.ts:1879-1893`; `water-operations.ts#armFrostProtection`; `water-rights.ts#applyWinteriseCompletion` | source-verified | Pass |
| Avoided stress loss | ET-deficit yield factor prices avoided stress from applied water | `yield.ts#etDeficitYieldFactor`; `soil.ts#waterStress` | source-verified | Pass |
| Annual cap | Right usage is bounded by the annual limit; a new year's right resets or is renewed | `water-rights.ts#ensureFieldWater`; `#normalizeWater` | source-verified | Pass |
| VRI economics | The delivered-depth vs charged-depth mismatch makes the water cost/profit readout wrong (both directions) until F27-01 is fixed | `water-rights.ts:1835,1848-1858` | source-verified | F27-01 |
| Second cycle | Irrigation can repeat on the same field; each order posts once and each event id is order-derived | `water-rights.ts#applyIrrigateCompletion` | source-verified | Pass |
| Year boundary | Right expiry is year-indexed; winterisation and frost records are dated by absolute ordinals | `water-rights.ts:252`; `#winterisationStatus`; `water-operations.ts` | source-verified | Pass |
| Drought | Capacity is cut transiently under drought; the permanent design capacity is not overwritten | `water-rights.ts#wellCapacityMm`; `water.ts:401-423` | source-verified | Pass |
| Terminal invariants | Water, finance and scheduled seams are validated each tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| 365-day terminal run | No fixed-seed persona run was executed; no terminal state, profit or NAV is claimed | - | not re-probed | Not verifiable |

## Economic result

**Not verifiable.** Costs and the yield benefit have engine-owned paths, but no fixed-seed 365-day run was executed, and F27-01 distorts the water cost of any VRI plan until fixed.
