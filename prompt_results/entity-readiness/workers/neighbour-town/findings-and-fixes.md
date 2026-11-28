# Findings and fixes — neighbour town (Milltown) (source-first re-audit)

All findings **source-verified** against current source; none from the prior report was resolved.

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`tools/registry/community.ts:726-756` prices any neighbour id without a `kind` gate; `neighbour-town` (kind `town`, `neighbours.json:51-60`) can be used as a cash counterparty. Sales consume a lot and post through the ledger — role-boundary gap, not a mint.

- **Fix:** Published `TRADE_COUNTERPARTY_KINDS` allow-list in `engine/community.ts`, enforced before pricing.
- **Positive regression:** Farm neighbour trade succeeds and mirrors standing.
- **Negative regression:** Town/water body/food bank/co-op trade returns `INVALID_COUNTERPARTY` with no state change.

### NB-02 (Low) — Town drift exposure is unconditional

`engine/community.ts:550-568` returns true for `kind === 'town'` before distance checks; the 2.5 km south placement only weights continuous risk (`driftComplaintRisk`, `:571-609`).

- **Fix:** Publish a per-kind maximum distance used in `neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** A town beyond the published buffer is not drift-exposed.
- **Negative regression:** An exposed town inside the setback yields `get_drift_risk` with enabling tool; caller distance cannot forge the band.

### NB-03 (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:400-422` prices neighbour standing net of `foodBank.donationStandingPoints`; `get_community` (`community.ts:357-368`) reports standing without the split and says relationships do not affect NAV.

- **Fix:** Publish `pricedStanding`/`donatedPoints` per neighbour in `get_community` and `buildObservation`; correct NAV description.
- **Positive regression:** Sales-raised standing shows a higher NAV standing line.
- **Negative regression:** Donation-only gain shows the same band with a flat NAV line and disclosed donated points.

### TO-01 (Medium) — Town donation eligibility is kind-based; distance unused by a town-facing gate

`neighbour-town` is donation-eligible because `DONATION_COUNTERPARTY_KINDS` includes `town` (`engine/community.ts:88-91`) and `counterpartyKindForNeighbour` returns `community` (`:100-106`). The persisted 2.5 km south distance is published in `get_community` and used only by generic drift weighting (`neighbourIsDriftExposed` true for towns, `:554-562`). No tool resolves the town id for a donation/setback gate, so the documented distance requirement has no hard consequence.

- **Fix:** Publish a town-facing distance/buffer rule and resolve `neighbour-town` (or all `kind==="town"`) in the relevant donation/trade gate; keep kind as eligibility authority.
- **Positive regression:** A donation to `neighbour-town` is accepted under the published kind/distance rule and `get_community` shows 2.5 km.
- **Negative regression:** A cash grain trade with the town is rejected with `INVALID_COUNTERPARTY` when towns are excluded from the trade allow-list.

## Now-fixed items

None. Every stale finding above remains reproducible in current source.
