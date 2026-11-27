# Stage 4: Spatial and setback interaction

## Claim under audit

Verify input purchases and terms read this standing rather than a caller label; no neighbour spatial seam is documented for suppliers.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-market.ts:622-628,733-738` reads only persisted state; `supplierStandingFactor` and `supplierStandingPriceMultiplier` are derived from `getReputationScore`. | source-verified | No caller label reaches availability or price. |
| Community catalogs | source-verified | `catalog/data/community/neighbours.json` lists seven neighbour ids (`neighbour-hansen`, `-orchard`, `-apiary`, `-creek`, `-town`, `-foodbank`, `-coop`) with `distance_km`, `bearing`, `sensitive_crop`, `water_body`; `landlords.json` lists only `landlord-hansen`. Neither file contains `processor`, `regulator` or `input_supplier` rows. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Spatial | no supplier distance/setback argument | n/a | none; supplier standing is global | none | n/a | n/a | n/a | `input-market.ts#placeInputOrder` | source-verified |

## Verdict

**Not functional (spatial) / fully functional (no caller label).** No supplier spatial seam exists source-verified; economics are state-derived. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: forged `standingScore` is ignored. Negative: a neighbour flag argument has no supplier effect.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
