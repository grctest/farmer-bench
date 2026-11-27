# Findings and fixes — The Milltown Food Bank

### FB-01 (High) — `trade_with_neighbour` has no kind gate: the food bank can be a cash sale outlet

`donate` restricts outlets to `DONATION_COUNTERPARTY_KINDS` (`engine/community.ts:88-91`, `tools/registry/community.ts:173-183`), but `trade_with_neighbour` resolves any neighbour id and immediately prices a buy/sell from catalogue base price and standing (`tools/registry/community.ts:726-756`). Nothing rejects `neighbour-foodbank`, so a cash sale to the non-cash-only counterparty is possible. This collapses the documented boundary (the sale still consumes a lot and posts a ledger entry, so it is not a mint).

- **Fix:** Add the same state-derived kind guard to `trade_with_neighbour`: reject `food_bank` (and `water_body`/`town` unless explicitly allowed) with `INVALID_COUNTERPARTY` + `validKinds` before pricing.
- **Positive regression:** `trade_with_neighbour` with `neighbour-hansen` (farm) sells a conforming lot and mirrors standing.
- **Negative regression:** `trade_with_neighbour` with `neighbour-foodbank` returns `INVALID_COUNTERPARTY`; no inventory, cash or standing changes and `donate` remains the only route.

### FB-02 (Medium) — Cash donations bypass the published intake capacity

Product donations check `quantity > remainingUnits` against `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1000` (`tools/registry/community.ts:1251-1265`, `engine/state/community-state.ts:58`). The cash branch (`:1319-1366`) checks only cash on hand and passes `unitsConsumed: 0`, so large cash amounts still grant standing up to +12 with no intake accounting.

- **Fix:** Convert cash amounts into intake units at a published cents-per-unit rate (or add a separate published cash cap) and reject `INTAKE_CAPACITY_EXCEEDED` when exhausted.
- **Positive regression:** A 25,000c cash donation within remaining intake posts one `charity` debit and grants the published gain once.
- **Negative regression:** A same-day cash replay returns `DUPLICATE_DONATION`; a donation beyond the published daily cash cap returns `INTAKE_CAPACITY_EXCEEDED` with `enablingTool: end_day`.

### FB-03 (Low) — Donation authority defaults to owner when `actingAs` is omitted

`donationPreconditions` defaults `actingAs` to `ORG_OWNER_ID` (`tools/registry/community.ts:184-191`), so owner authorization is vacuous unless the caller volunteers a different id.

- **Fix:** Require explicit `actingAs`/`operatorId` for binding community actions, or have the dispatcher supply the authenticated operator id.
- **Positive regression:** An explicitly authorised delegate with a supervision record donates a sound lot.
- **Negative regression:** A call with no `actingAs` and one from an unauthorised operator are rejected before inventory or standing changes.

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`trade_with_neighbour` resolves any neighbour by id and prices a buy/sell without checking `kind` (`tools/registry/community.ts:726-756`). Water bodies, towns and food banks are therefore usable as arbitrary cash counterparties although their documented roles are setback/donation/community. This is a role-boundary gap, not a mint: sales still consume a lot and post through the ledger.

- **Fix:** Introduce a published `TRADE_COUNTERPARTY_KINDS` allow-list (at minimum `farm`, `beekeeper`) and reject other kinds with `INVALID_COUNTERPARTY` + `validKinds` before pricing.
- **Positive regression:** A sale to `neighbour-hansen` (farm) succeeds and mirrors neighbour standing.
- **Negative regression:** A sale to a water body/town/food bank returns `INVALID_COUNTERPARTY`; no lot, cash or standing changes.

### NB-03 (Low) — NAV prices neighbour standing but donations are neutralised without disclosure

`scoreFarmRun` prices neighbour standing with `STANDING_CENTS_PER_POINT` while subtracting `foodBank.donationStandingPoints` (`engine/scoring.ts:399-422`). A standing gain from interaction is priced; a donation-origin gain is neutralised. `get_community` reports the same standing without marking which points are priced.

- **Fix:** Publish `pricedStanding`/`donatedPoints` per neighbour in `get_community` and `buildObservation` beside the band.
- **Positive regression:** A neighbour raised by two sales shows a higher priced standing and a higher NAV standing line.
- **Negative regression:** A neighbour raised only by a donation shows the same band but a flat NAV standing line, with the donated points disclosed.

