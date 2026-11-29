# Findings and fixes — Milltown Food Bank (source-first re-audit)

All findings below are **source-verified** against current source. No prior food-bank finding was resolved. Each has an exact file/symbol fix and positive/negative regression scenarios.

### FB-01 (High) — `trade_with_neighbour` has no kind gate: the food bank is a cash sale outlet

`donate` restricts outlets to `DONATION_COUNTERPARTY_KINDS = ['food_bank','town']` (`src/farmbench/engine/community.ts#donationPreconditions:173-183`, `src/farmbench/tools/registry/community.ts:1244-1250`) but `trade_with_neighbour` resolves any neighbour id and prices a buy/sell from catalogue base price and standing (`src/farmbench/tools/registry/community.ts:720-760`). Nothing rejects `neighbour-foodbank`, so a cash sale to the non-cash-only counterparty is possible. The sale consumes a lot and posts a balanced ledger entry, so this is a boundary collapse rather than a mint — High because it silently defeats the documented cash/non-cash invariant. Identity: `neighbours.json` `neighbour-foodbank` `kind:'food_bank'`, 3.1 km south, standing 50.

- **Fix:** add a state-derived kind guard in `src/farmbench/tools/registry/community.ts#trade_with_neighbour` (near `:730`): reject `food_bank`/`water_body`/`town`/`coop` with `INVALID_COUNTERPARTY` and `validKinds` before pricing, sourced from a new `TRADE_COUNTERPARTY_KINDS` in `engine/community.ts`.
- **Positive regression:** `trade_with_neighbour` with `neighbour-hansen` (farm) sells a conforming lot and mirrors standing.
- **Negative regression:** `trade_with_neighbour` with `neighbour-foodbank` returns `INVALID_COUNTERPARTY`; no inventory, cash or standing changes and `donate` remains the only route.

### FB-02 (Medium) — Cash donations bypass the published intake capacity

Product donations check `quantity > remainingUnits` against `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1000` (`tools/registry/community.ts:1251-1265`, `engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS:58`). The cash branch (`tools/registry/community.ts:1338-1366`) checks only cash on hand and passes `unitsConsumed: 0` to `commitDonation` (`:1355-1363`), so arbitrarily large cash amounts still grant standing up to +12 (`:1353`) with no intake accounting.

- **Fix:** in `src/farmbench/tools/registry/community.ts` cash branch near `:1338`, convert cash into intake units at a published cents-per-unit rate (or add a separate published daily cash cap) and reject `INTAKE_CAPACITY_EXCEEDED` when exhausted.
- **Positive regression:** a 25,000¢ cash donation within remaining intake posts one `charity` debit and grants the published gain once.
- **Negative regression:** a same-day replay returns `DUPLICATE_DONATION`; a donation beyond the published daily cash cap returns `INTAKE_CAPACITY_EXCEEDED` with `enablingTool: end_day`.

### FB-03 (Low) — Donation authority defaults to owner when `actingAs` is omitted

`donationPreconditions` (`tools/registry/community.ts:184-191`) defaults `actingAs` to `ORG_OWNER_ID`; `canSupervise` runs only for a non-owner id, so owner authorization is vacuous unless the caller volunteers another id. `ORG_OWNER_ID` governance is therefore caller-declared, not dispatcher-bound.

- **Fix:** in `src/farmbench/tools/registry/community.ts#donationPreconditions:184-186`, require an explicit `actingAs`/`operatorId` for binding community actions or have the dispatcher supply the authenticated operator id.
- **Positive regression:** an explicitly authorised delegate with a supervision record donates a sound lot.
- **Negative regression:** a call with no `actingAs` and one from an unauthorised operator are rejected before inventory/standing changes.

### NB-01 (Medium) — Generic trade accepts non-commercial neighbour kinds

Same root as FB-01: `trade_with_neighbour` (`community.ts:720-760`) prices any neighbour, including water bodies, towns, food banks and co-ops. Listed separately because it affects all eight entity audits; fixing the shared kind gate resolves them together.

- **Fix:** published `TRADE_COUNTERPARTY_KINDS` allow-list in `engine/community.ts`, enforced in `trade_with_neighbour` before pricing.
- **Positive regression:** farm neighbour trade succeeds and mirrors standing.
- **Negative regression:** water body/town/food bank/co-op trade returns `INVALID_COUNTERPARTY` with no state change.

### NB-03 (Low) — NAV prices neighbour standing but donated points are undisclosed

`engine/scoring.ts:399-422` prices neighbour standing via `STANDING_CENTS_PER_POINT` (`:259`) net of `foodBank.donationStandingPoints` (`:410-418`), but `get_community`'s description says "Relationships are not assets and do not affect NAV" (`tools/registry/community.ts:362`) and `communityReport` (`engine/community.ts:382-428`) reports standing/band/distance/direction without a priced-vs-donated split.

- **Fix:** in `src/farmbench/engine/community.ts#communityReport` and `tools/registry/community.ts:362`, publish `pricedStanding`/`donatedPoints` per neighbour beside the band and correct the NAV description.
- **Positive regression:** a neighbour raised by two sales shows higher priced standing and a higher NAV standing line.
- **Negative regression:** a donation-only gain shows the same band but a flat NAV standing line, with donated points disclosed.

## Now-fixed items

None. Every finding above remains reproducible in current source (evidence class: **source-verified**). The food-bank identity, safety gate, replay guard and NAV-neutralization logic were re-checked and are intact; no stale finding was dropped.
