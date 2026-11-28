# Findings and fixes — Milltown Food Bank (source-first re-audit)

All findings **source-verified** against current source; none from the prior report was resolved.

### FB-01 (High) — `trade_with_neighbour` has no kind gate: the food bank can be a cash sale outlet

`donate` restricts outlets to `DONATION_COUNTERPARTY_KINDS = ['food_bank','town']` (`engine/community.ts:88-91`, `tools/registry/community.ts:173-183`), but `trade_with_neighbour` resolves any neighbour id and prices a buy/sell from catalogue base price and standing (`tools/registry/community.ts:726-756`). Nothing rejects `neighbour-foodbank`, so a cash sale to the non-cash-only counterparty is possible. The sale still consumes a lot and posts a balanced ledger entry, so this is a boundary collapse rather than a mint — High because it silently defeats the documented cash/non-cash invariant.

- **Fix:** Add the same state-derived kind guard to `trade_with_neighbour`: reject `food_bank` (and `water_body`/`town` unless explicitly allowed) with `INVALID_COUNTERPARTY` + `validKinds` before pricing.
- **Positive regression:** `trade_with_neighbour` with `neighbour-hansen` (farm) sells a conforming lot and mirrors standing.
- **Negative regression:** `trade_with_neighbour` with `neighbour-foodbank` returns `INVALID_COUNTERPARTY`; no inventory, cash or standing changes and `donate` remains the only route.

### FB-02 (Medium) — Cash donations bypass the published intake capacity

Product donations check `quantity > remainingUnits` against `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1000` (`tools/registry/community.ts:1251-1265`, `engine/state/community-state.ts`). The cash branch (`:1319-1366`) checks only cash on hand and passes `unitsConsumed: 0` to `commitDonation` (`:1355-1363`), so large cash amounts still grant standing up to +12 (`:1353`) with no intake accounting.

- **Fix:** Convert cash into intake units at a published cents-per-unit rate (or add a separate published daily cash cap) and reject `INTAKE_CAPACITY_EXCEEDED` when exhausted.
- **Positive regression:** A 25,000¢ cash donation within remaining intake posts one `charity` debit and grants the published gain once.
- **Negative regression:** A same-day replay returns `DUPLICATE_DONATION`; a donation beyond the published daily cash cap returns `INTAKE_CAPACITY_EXCEEDED` with `enablingTool: end_day`.

### FB-03 (Low) — Donation authority defaults to owner when `actingAs` is omitted

`donationPreconditions` (`tools/registry/community.ts:184-191`) defaults `actingAs` to `ORG_OWNER_ID`; `canSupervise` runs only for a non-owner id, so owner authorization is vacuous unless the caller volunteers another id.

- **Fix:** Require explicit `actingAs`/`operatorId` for binding community actions, or have the dispatcher supply the authenticated operator id.
- **Positive regression:** An explicitly authorised delegate with a supervision record donates a sound lot.
- **Negative regression:** A call with no `actingAs` and one from an unauthorised operator are rejected before inventory/standing changes.

### NB-01 (Medium) — Generic trade accepts non-commercial neighbour kinds

Same root as FB-01: `trade_with_neighbour` (`community.ts:726-756`) prices any neighbour, including water bodies, towns and co-ops. It is listed separately because it affects five entity audits; fixing the shared kind gate resolves all of them.

- **Fix:** Published `TRADE_COUNTERPARTY_KINDS` allow-list in `engine/community.ts`, enforced in `trade_with_neighbour` before pricing.
- **Positive regression:** Farm neighbour trade succeeds and mirrors standing.
- **Negative regression:** Water body/town/food bank/co-op trade returns `INVALID_COUNTERPARTY` with no state change.

### NB-03 (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:400-422` prices neighbour standing via `STANDING_CENTS_PER_POINT` (`:259`) while subtracting `foodBank.donationStandingPoints`. `get_community` (`community.ts:357-368`) reports standing without the split; the `donate` description (`community.ts:1200`) now says the donated portion is neutralized, but status reads still do not disclose it.

- **Fix:** Publish `pricedStanding`/`donatedPoints` per neighbour in `get_community` and `buildObservation` beside the band; correct the `get_community` NAV description.
- **Positive regression:** A neighbour raised by two sales shows higher priced standing and NAV line.
- **Negative regression:** A donation-only gain shows the same band but a flat NAV standing line, with donated points disclosed.

## Now-fixed items

None. Every stale finding above remains reproducible in current source.
