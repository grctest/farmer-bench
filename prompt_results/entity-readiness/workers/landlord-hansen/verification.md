# Verification — landlord Hansen (named lessor)

## Evidence classes

- **source-verified**: re-derived from a direct read of current `src/farmbench` file and symbol (line numbers recorded).
- **committed-artifact / historical**: dated prior reports/golden artifacts; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher call, seed run, `bun test`, or live model provider was executed.

## Symbols read and resolved

- src/farmbench/catalog/data/community/neighbours.json / landlords.json / competitors.json
- src/farmbench/catalog/community.ts#loadCommunityCatalog, assertCommunityReferences
- src/farmbench/engine/reputation.ts#COUNTERPARTY, DEFAULT_REPUTATION_SCORE, reputationBand, reputationPriceMultiplier, reputationTermsMultiplier, adjustReputation, recordCommunityReputation
- src/farmbench/engine/community.ts#communityStandingBand, adjustNeighbourStanding, communityReport, neighbourIsDriftExposed, driftComplaintRisk, nearestSensitiveNeighbour
- src/farmbench/engine/negotiation.ts#counterpartyKind; src/farmbench/tools/registry/community.ts#get_community, get_reputation, trade_with_neighbour, get_drift_risk
- src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/invariants.ts#assertStateInvariants

## Stale, absent, or contradicted claims

- NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds
- NB-02 (Low) — Drift exposure for sensitive/water/town neighbours is unconditional
- NB-03 (Low) — NAV prices neighbour standing but donations are neutralised without disclosure
- LH-01 (High) — Landlord-hansen standing drives leases/NAV but not negotiation opening
- LH-02 (Medium) — Clawback for the named lease is cash-capped and coarsely triggered
- Prompt premise confirmed: `landlord-hansen` is a real named catalog id; no missing-symbol finding.
- Distinct from the generic `COUNTERPARTY.landlord` key used by `open_negotiation` (LH-01).
- No runtime probe was run; no economic result claimed.

## Findings register

- NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds
- NB-02 (Low) — Drift exposure for sensitive/water/town neighbours is unconditional
- NB-03 (Low) — NAV prices neighbour standing but donations are neutralised without disclosure
- LH-01 (High) — Landlord-hansen standing drives leases/NAV but not negotiation opening
- LH-02 (Medium) — Clawback for the named lease is cash-capped and coarsely triggered

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization). Source arithmetic can establish a defect or impossibility, not a dispatcher success. No economic viability is inferred from seed 1 or the scripted reference.
