# Verification — neighbour town (Milltown) (source-first re-audit)

## Evidence classes

- **source-verified**: direct reads of current `src/farmbench` with exact symbols/lines; used for all findings and stage claims.
- **committed-artifact / historical**: prior 2026-11-27 reports; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher run, seed run, `bun test`, or live model. No economic result claimed.

## Symbols read and resolved

- `catalog/data/community/neighbours.json:51-60` (town, 2.5 km south, standing 50)
- `engine/community.ts#createNeighbourState#findNeighbour#DONATION_COUNTERPARTY_KINDS#counterpartyKindForNeighbour#communityStandingBand#neighbourIsDriftExposed#driftComplaintRisk#nearestSensitiveNeighbour`
- `engine/reputation.ts#COUNTERPARTY#DEFAULT_REPUTATION_SCORE#reputationBand#reputationPriceMultiplier#reputationTermsMultiplier#adjustReputation#recordCommunityReputation`
- `tools/registry/community.ts#get_community#get_reputation#trade_with_neighbour#donate#get_drift_risk`
- `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`

## Stale, absent or contradicted claims

- NB-01/02/03 and TO-01 re-verified present; none fixed.
- Confirmed correct: catalog record/key exists, state persisted, reputation key `neighbour:<id>`, scoring survives tick.
- No runtime probe; no economic viability inferred.

## Findings register

- NB-01 (Medium), NB-02 (Low), NB-03 (Low), TO-01 (Medium). **Now-fixed items: none.**

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization).
