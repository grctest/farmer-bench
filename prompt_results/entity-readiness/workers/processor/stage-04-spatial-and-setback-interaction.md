# Stage 4: Spatial and setback interaction

## Claim under audit

Verify the processor interaction uses `distance_km`, `bearing`, `sensitive_crop` or `water_body` where the documented seam requires it.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Community catalogs | source-verified | `catalog/data/community/neighbours.json` lists seven neighbour ids (`neighbour-hansen`, `-orchard`, `-apiary`, `-creek`, `-town`, `-foodbank`, `-coop`) with `distance_km`, `bearing`, `sensitive_crop`, `water_body`; `landlords.json` lists only `landlord-hansen`. Neither file contains `processor`, `regulator` or `input_supplier` rows. |
| `recordWelfareReputation` takes only `(state, herdId, welfareScore)` (`reputation.ts:325-338`); no neighbour flags reach it | source-verified | The welfare seam has no spatial inputs. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Spatial seam | no tool action exposes processor distance/setback | n/a | none | none | neighbour flags live only in `neighbours.json` and `community.ts` complaint logic | no processor setback alert found | none | `reputation.ts#recordWelfareReputation`, `community.ts#recordNeighbourComplaint` | source-verified |

## Verdict

**Not functional (spatial).** No processor-scoped spatial seam exists source-verified. This is expected under the scope guardrail (processor is not a neighbour), so it is recorded as absent rather than as a full-loop blocker. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: a drift complaint against `neighbour-orchard` uses its `sensitive_crop`/`distance_km` (`community.ts`). Negative: attempt a `processor` setback argument and confirm no such handler accepts it.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
