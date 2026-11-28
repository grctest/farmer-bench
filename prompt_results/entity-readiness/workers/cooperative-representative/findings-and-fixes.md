# Findings and fixes — Prairie Growers Co-op representative (source-first re-audit)

All findings **source-verified** against current source; none from the prior report was resolved.

### CR-01 (Medium) — Premium gated by buyer band, not the published neighbour band

`tools/registry/community.ts:534-542` applies the catalog `price_premium_pct` (2%, `markets.json:46`) only when `getBuyerStanding(state, COOP_DELIVERY_BUYER_ID).band === 'trusted'` (band ≥ 85, `reputation.ts:96-103`). A member with high `neighbour-coop` standing but a blended `coop_contract` score below 85 gets no premium. The two stores are mirrored (`community.ts:680-685`, `community.ts:461-484`) but not numerically identical; "standing changes premium" only holds in the top buyer band. The tool description does disclose "published trusted-member premium" (`:378`).

- **Fix:** Resolve the premium from one authority (published buyer-band threshold or `communityStandingBand(neighbour.standing)`) and publish the threshold in observations/rejection data.
- **Positive regression:** With `coop_contract` score 90 and a conforming lot, `deliver_to_coop` reports `premiumPct=2` and cash 2% above the graded quote.
- **Negative regression:** Score 84 yields `premiumPct=0` with the threshold explained; caller-supplied `premium` stays in `ignoredArgs` (`:423-428`).

### CR-02 (Medium) — Community authority defaults to `ORG_OWNER_ID` when `actingAs` is omitted

`tools/registry/community.ts:184-191`: `actingAs = stringArgAny(..., 'operatorId') || ORG_OWNER_ID`; `canSupervise` only runs for a non-owner id. An unattributed call is therefore treated as owner action for `donate`, `deliver_to_coop` and neighbour trade.

- **Fix:** Have the dispatcher supply the authenticated operator id and reject calls that omit it with `NO_AUTHORITY` + `enablingTool: delegate_work_order`.
- **Positive regression:** Explicit `actingAs=ORG_OWNER_ID` with a valid delivery settles and posts one ledger entry.
- **Negative regression:** Omitted `actingAs` and an unauthorised id both return `NO_AUTHORITY` with no inventory/cash/standing change.

### NB-01 (Medium) — `trade_with_neighbour` accepts non-commercial kinds

`tools/registry/community.ts:726-756` resolves any neighbour id and prices a buy/sell without checking `kind`. The co-op (kind `coop`, `neighbours.json:73-82`) can be used as an arbitrary cash counterparty despite being a marketing channel with its own delivery contract. Sales still consume a lot and post through the ledger, so this is a role-boundary gap, not a mint.

- **Fix:** Add a published `TRADE_COUNTERPARTY_KINDS` allow-list (at minimum `farm`, `beekeeper`) and reject other kinds with `INVALID_COUNTERPARTY` + `validKinds` before pricing.
- **Positive regression:** A sale to `neighbour-hansen` (farm) succeeds and mirrors standing.
- **Negative regression:** A trade with `neighbour-coop`, water body, town or food bank returns `INVALID_COUNTERPARTY`; no lot, cash or standing changes.

### NB-03 (Low) — NAV prices neighbour standing but donated points are undisclosed

`engine/scoring.ts:400-422` prices neighbour standing with `STANDING_CENTS_PER_POINT` (`:259`) while subtracting `foodBank.donationStandingPoints`. `get_community` (`community.ts:357-368`) reports the same standing and says relationships "do not affect NAV"; `get_reputation` (`:303-329`) reports band/multiplier/kind but no priced-vs-donated split.

- **Fix:** Publish `pricedStanding`/`donatedPoints` per neighbour in `get_community` and `buildObservation` beside the band; correct the NAV description.
- **Positive regression:** A neighbour raised by two sales shows higher priced standing and a higher NAV standing line.
- **Negative regression:** A neighbour raised only by donation shows the same band but a flat NAV standing line, with donated points disclosed.

## Now-fixed items

None. Every stale finding above remains reproducible in current source.
