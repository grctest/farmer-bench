# Findings and fixes — landlord Hansen (named lessor) (source-first re-audit)

All findings below are **source-verified** against current source. None of the prior findings was resolved. Each has an exact file/symbol fix and positive/negative regression scenarios.

### LH-01 (High) — Named-lessor standing drives leases/NAV but not the negotiation opening

`landlord-hansen` is a real catalogued lessor (`catalog/data/community/landlords.json:4-8`, `NAMED_LANDLORD_ID` at `engine/lease-shared.ts:11`) stamped into the opening lease (`engine/scenario.ts#buildStartingState`). `reputation.ts#landlordReputationKey` resolves it for lease renewal (`engine/lease-engine.ts:1230`, `:1499`), rent renegotiation (`tools/registry/community.ts:1468`), land auctions (`tools/registry/land-auctions.ts:630`) and NAV (`engine/scoring.ts:426`), and `negotiation.ts#counterpartyKind` classifies it as `landlord`. But `open_negotiation` reads the generic `COUNTERPARTY.landlord` score (`tools/registry/advanced-systems.ts:383-388`), so standing earned by the named lessor does not price the negotiation.

- **Fix:** in `src/farmbench/tools/registry/advanced-systems.ts` near `:386`, resolve the relationship score via `landlordReputationKey(state, subjectId)` instead of `COUNTERPARTY.landlord`, and publish the resolved key in `data`.
- **Positive regression:** after named-lessor standing rises to 60, a new negotiation reports `relationshipScore=60` and shifted terms.
- **Negative regression:** with no lease history the named key resolves to neutral 50, reported explicitly, never silently switching to the generic key mid-session.

### LH-02 (Medium) — Named lease clawback is cash-capped and coarsely triggered

Conservation breaches on the named lease post through `engine/lease-engine.ts#applyLeaseClawback:1297-1359` but are capped by current cash (`:1315-1319`, zero cash → no-op) and triggered by any standing crop on the enrolled parcel (`engine/finance/transfers-night.ts:317-323`), not by the persisted restriction code plus a specific crop. The named lessor id appears only in the notice text (`:1348-1355`), not as a separate reputation consequence.

- **Fix:** in `src/farmbench/engine/lease-engine.ts#applyLeaseClawback` post the full clawback to `accounts_payable` when cash is short, and in `src/farmbench/engine/finance/transfers-night.ts:317-323` trigger from `conservationRestriction.code` plus the current field crop.
- **Positive regression:** a breach posts a full balanced clawback and a `LEASE_CLARITY_BREACH` notice tied to the named lease id.
- **Negative regression:** a zero-cash breach leaves a payable obligation (not a silent no-op); a conforming cover crop posts no clawback.

### NB-01 (Medium) — Generic trade accepts non-commercial neighbour kinds

`tools/registry/community.ts:720-760` prices any neighbour by id without a `kind` gate; water bodies, towns, food banks and co-ops are usable as cash counterparties. Sales consume a lot and post through the ledger — role-boundary gap, not a mint.

- **Fix:** published `TRADE_COUNTERPARTY_KINDS` allow-list in `src/farmbench/engine/community.ts`, enforced in `trade_with_neighbour` before pricing.
- **Positive regression:** farm neighbour trade succeeds and mirrors standing.
- **Negative regression:** non-commercial kinds return `INVALID_COUNTERPARTY` with no state change.

### NB-02 (Low) — Drift exposure for sensitive/water/town neighbours is unconditional

`community.ts#neighbourIsDriftExposed:550-568` returns true for beekeeper/water body/sensitive crop/town before the distance check; `driftComplaintRisk:571-609` uses distance only as weight.

- **Fix:** publish a per-kind maximum distance used in `src/farmbench/engine/community.ts#neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** a sensitive neighbour beyond the published buffer is not drift-exposed for an unrelated spray.
- **Negative regression:** an exposed neighbour inside the setback yields `get_drift_risk` with the enabling tool.

### NB-03 (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:399-422` prices neighbour standing net of `foodBank.donationStandingPoints`; `get_community` (`tools/registry/community.ts:362`) reports standing without the split and says relationships do not affect NAV.

- **Fix:** publish `pricedStanding`/`donatedPoints` per neighbour in `src/farmbench/engine/community.ts#communityReport` and `buildObservation`; correct NAV description.
- **Positive regression:** sales-raised standing shows a higher NAV standing line.
- **Negative regression:** donation-only gain shows the same band with a flat NAV line and disclosed donated points.

## Now-fixed items

None. Every finding above remains reproducible in current source (evidence class: **source-verified**). The named-lessor catalog identity, lease stamping and NAV resolution were re-checked and are intact.
