# Findings and fixes — neighbour town (Milltown) (source-first re-audit)

All findings below are **source-verified** against current source. None of the prior findings was resolved. Each has an exact file/symbol fix and positive/negative regression scenarios.

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`tools/registry/community.ts:720-760` prices any neighbour by id without a `kind` gate; `neighbour-town` (kind `town`, `catalog/data/community/neighbours.json`) can be used as a cash counterparty. Sales consume a lot and post through the ledger — role-boundary gap, not a mint.

- **Fix:** published `TRADE_COUNTERPARTY_KINDS` allow-list in `src/farmbench/engine/community.ts`, enforced before pricing in `src/farmbench/tools/registry/community.ts#trade_with_neighbour`.
- **Positive regression:** farm neighbour trade succeeds and mirrors standing.
- **Negative regression:** town/water body/food bank/co-op trade returns `INVALID_COUNTERPARTY` with no state change.

### TO-01 (Medium) — Town donation eligibility is kind-based; distance unused by a town-facing gate

`neighbour-town` is donation-eligible because `DONATION_COUNTERPARTY_KINDS` includes `town` (`engine/community.ts:88-91`) and `counterpartyKindForNeighbour` returns `community` (`:100-106`). The persisted 2.5 km south distance is published in `get_community` and used only by generic drift weighting (`neighbourIsDriftExposed` true for towns, `:554-562`). No tool resolves the town id for a donation/setback gate, so the documented distance requirement has no hard consequence. A source-wide search finds `neighbour-town` only in `neighbours.json`.

- **Fix:** publish a town-facing distance/buffer rule and resolve `neighbour-town` (or all `kind === 'town'`) in the relevant donation/trade gate; keep kind as eligibility authority.
- **Positive regression:** a donation to `neighbour-town` is accepted under the published kind/distance rule and `get_community` shows 2.5 km.
- **Negative regression:** a cash grain trade with the town is rejected with `INVALID_COUNTERPARTY` when towns are excluded from the trade allow-list.

### NB-02 (Low) — Town drift exposure is unconditional

`community.ts#neighbourIsDriftExposed:554-562` returns true for `kind === 'town'` before distance checks; the 2.5 km south placement only weights continuous risk (`driftComplaintRisk:571-609`).

- **Fix:** publish a per-kind maximum distance used in `src/farmbench/engine/community.ts#neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** a town beyond the published buffer is not drift-exposed.
- **Negative regression:** an exposed town inside the setback yields `get_drift_risk` with enabling tool; caller distance cannot forge the band.

### NB-03 (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:399-422` prices neighbour standing net of `foodBank.donationStandingPoints`; `get_community` (`tools/registry/community.ts:362`) reports standing without the split and says relationships do not affect NAV.

- **Fix:** publish `pricedStanding`/`donatedPoints` per neighbour in `src/farmbench/engine/community.ts#communityReport` and `buildObservation`; correct NAV description.
- **Positive regression:** sales-raised standing shows a higher NAV standing line.
- **Negative regression:** donation-only gain shows the same band with a flat NAV line and disclosed donated points.

## Now-fixed items

None. Every finding above remains reproducible in current source (evidence class: **source-verified**). The catalog identity, donation-kind eligibility and persisted-standing math were re-checked and are intact.
