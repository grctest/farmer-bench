# Verification — neighbour orchard (Orchard Ridge) (source-first re-audit)

## Evidence classes

- **source-verified**: direct reads of current `src/farmbench` with exact symbols/lines; used for all findings and stage claims.
- **committed-artifact / historical**: prior 2026-11-27 reports; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher run, seed run, `bun test`, or live model. No economic result claimed.

## Symbols read and resolved

- `catalog/data/community/neighbours.json:17-27` (45 acres pumpkin, 1.2 km east, `sensitive_crop: true`)
- `catalog/community.ts#loadCommunityCatalog#assertCommunityReferences`; `engine/community.ts#createNeighbourState#findNeighbour#neighboursForCrop#communityStandingBand#communityStandingMultiplier#communityTermsMultiplier#adjustNeighbourStanding#communityReport#neighbourIsDriftExposed#driftComplaintRisk#nearestSensitiveNeighbour`
- `engine/reputation.ts#COUNTERPARTY#DEFAULT_REPUTATION_SCORE#reputationBand#reputationPriceMultiplier#reputationTermsMultiplier#adjustReputation#recordCommunityReputation#landlordReputationKey`
- `engine/crop-interventions.ts:285` (live drift-exposure caller); `tools/work-order-planning.ts:454` (live nearest-neighbour caller)
- `tools/registry/community.ts#get_community#get_reputation#trade_with_neighbour#get_drift_risk`
- `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`
- `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#availableToolsForState`

## Stale, absent or contradicted claims

- NB-01/02/03 and OR-01 re-verified present; none fixed.
- Confirmed correct: catalog record/reputation key exists, state persisted, `recordCommunityReputation` uses `neighbour:<id>`, scoring survives tick.
- No runtime probe; no economic viability inferred.

## Findings register

- NB-01 (Medium), NB-02 (Low), NB-03 (Low), OR-01 (Low). **Now-fixed items: none.**

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization).
