# Findings and fixes — landlord Hansen (named lessor) (source-first re-audit)

All findings **source-verified** against current source; none from the prior report was resolved.

### LH-01 (High) — Named-lessor standing drives leases/NAV but not negotiation opening

`landlord-hansen` is a real catalogued lessor (`catalog/data/community/landlords.json:4-8`, `NAMED_LANDLORD_ID` at `engine/lease-shared.ts:11`) stamped into the opening lease (`engine/scenario.ts:375`). `landlordReputationKey` resolves it for lease renewal (`engine/lease-engine.ts:1189+`), rent renegotiation (`tools/registry/community.ts:1468`) and NAV (`engine/scoring.ts:426`), and `counterpartyKind` classifies it as `landlord` (`engine/negotiation.ts:51-56`). But `open_negotiation` reads the generic `COUNTERPARTY.landlord` score (`tools/registry/advanced-systems.ts:383-385`), so standing earned by the named lessor does not price the negotiation. This is landlord LD-01 restated for the named entity.

- **Fix:** Resolve `open_negotiation` relationship score via `landlordReputationKey(state, subjectId)` and publish the resolved key in status.
- **Positive regression:** After named-lessor standing rises to 60, a new negotiation reports `relationshipScore=60` and shifted terms.
- **Negative regression:** With no lease history the named key resolves to neutral 50, reported explicitly, never silently switching to generic mid-session.

### LH-02 (Medium) — Named lease clawback is cash-capped and coarsely triggered

Conservation breaches on the named lease post through `applyLeaseClawback` (`engine/lease-engine.ts:1293-1355`) but are capped by current cash (`:1311-1315`, zero cash → no-op) and triggered by any standing crop on the enrolled parcel (`engine/finance/transfers-night.ts:317-323`), not by the persisted restriction code. The named lessor id appears only in the notice text (`lease-engine.ts:1351`), not as a separate standing consequence.

- **Fix:** Post the full clawback to `accounts_payable` when cash is short and trigger from `conservationRestriction.code` plus current field crop.
- **Positive regression:** A breach posts a full balanced clawback and `LEASE_CLARITY_BREACH` notice tied to the named lease id.
- **Negative regression:** A zero-cash breach leaves a payable obligation (not a silent no-op); a conforming cover crop posts no clawback.

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`tools/registry/community.ts:726-756` prices any neighbour by id without a `kind` gate; water bodies, towns, food banks and co-ops are therefore usable as cash counterparties. Sales consume a lot and post through the ledger — role-boundary gap, not a mint.

- **Fix:** Published `TRADE_COUNTERPARTY_KINDS` allow-list in `engine/community.ts`, enforced before pricing.
- **Positive regression:** Farm neighbour trade succeeds and mirrors standing.
- **Negative regression:** Non-commercial kinds return `INVALID_COUNTERPARTY` with no state change.

### NB-02 (Low) — Drift exposure for sensitive/water/town neighbours is unconditional

`engine/community.ts:550-568` returns true for beekeeper/water body/sensitive crop/town before the distance check; `driftComplaintRisk` (`:571-609`) uses distance only as weight.

- **Fix:** Publish a per-kind maximum distance used in `neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** A sensitive neighbour beyond the published buffer is not drift-exposed for an unrelated spray.
- **Negative regression:** An exposed neighbour inside the setback yields `get_drift_risk` with the enabling tool.

### NB-03 (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:400-422` prices neighbour standing net of `foodBank.donationStandingPoints`; `get_community` (`community.ts:357-368`) reports standing without the split and says relationships do not affect NAV.

- **Fix:** Publish `pricedStanding`/`donatedPoints` per neighbour in `get_community` and `buildObservation`; correct NAV description.
- **Positive regression:** Sales-raised standing shows a higher NAV standing line.
- **Negative regression:** Donation-only gain shows the same band with a flat NAV line and disclosed donated points.

## Now-fixed items

None. Every stale finding above remains reproducible in current source.
