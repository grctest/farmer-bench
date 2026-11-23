# Stage 3 — Depreciation

Age and hours depreciation are **not** decorative: `auctionRealisedGrossCents` multiplies book by condition, an hours factor and an age factor before market-day noise, and `settle_machine_auction` settles that engine-derived hammer price into cash. However, the effect is confined to the auction tool set; the direct-sale tool uses a different formula that ignores both factors, and both paths apply condition twice for machines whose book basis falls back to an already condition-scaled resale value.

## What works

- `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`, `AUCTION_HOURS_SCALE = 4000` (`src/farmbench/engine/machinery.ts:889-894`); the hours factor is `1/(1 + engineHours/4000)` and the age factor is `max(0.4, 1 − ageYears×0.04)` (`:956-960`).
- `auctionRealisedGrossCents` draws noise on the `machinery.auction` stream and returns `grossCents` clamped at zero (`:926-979`); `auctionMeetsReserve` enforces a caller-supplied reserve as a filter on the engine price, never as a price source (`:982-996`).
- Settlement is real: `settle_machine_auction` calls the pricer (`src/farmbench/tools/registry/machinery-auction.ts:157-165`), checks the reserve (`:166-189`), nets 3% commission plus flat transport via `auctionSettlement` (`:191-192`; `machinery.ts:1008-1027`), posts cash/equipment/gain/loss through `applyEffects` (`:199-246`), records the realised price on the listing (`:247-252`) and removes the machine from state (`:254-262`). [[lat.md/machinery-labor#Acquisition and auctions]] [[lat.md/finance#Ledger]]
- A second live path, `sell_machine`, also derives its quote from state and rejects caller prices (`src/farmbench/tools/registry/machinery.ts:483-504,550-577`).

## What is broken or missing for an AI agent

- **Age never reaches the direct sale.** `sell_machine` computes `grossCents = round(machine.resaleValueCents × (machine.condition/100) × 0.75)` (`registry/machinery.ts:499-501`). Neither `machineAgeYears` nor `AUCTION_AGE_DEPRECIATION_PER_YEAR` is imported by that file (import list at `:18-33`). A high-hour old machine and a fresh one of the same condition are quoted identically.
- **Condition is double-counted in both sale paths.** `resaleValueCents` is already `fullConditionValueCents × condition/100` (`machinery.ts:243-255`), so multiplying by `condition/100` again in `sell_machine` (`:499-501`) squares the condition factor. The auction path does the same for machines without `purchaseCostCents`: `settle_machine_auction` falls back to `bookCents = machine.resaleValueCents` (`machinery-auction.ts:156`), which `auctionRealisedGrossCents` then multiplies by `conditionFactor` again (`machinery.ts:955,974`). Opening-fleet machines have no `purchaseCostCents` (`src/farmbench/engine/scenario.ts:355-378`), so this is the default starting-fleet case, not an edge case.
- **The age-aware path has no committed driver.** Grep across `src/farmbench/runner/` finds no `list_machine_auction`, `settle_machine_auction` or `relist_machine_auction` call; the only end-to-end callers are unit tests (`tests/unit/engine/machinery-configuration-uptime.test.ts:832-863`; `tests/unit/tools/registry-inventory.test.ts:264,345,409`). The `cash_out` driver calls only `sell_machine` (`src/farmbench/runner/lifecycle-drivers.ts:985-997`).
- **Buyer standing is untouched.** The machinery tool file imports `adjustReputation` only for contractor cancellation/bookings (`registry/machinery.ts:1346,1431`), not for either sale path, so machine depreciation never reaches a buyer-standing channel. [[lat.md/marketing-channels#Direct channels]]

## How to fix

- Route `sell_machine` through one shared engine pricer (e.g. `auctionRealisedGrossCents` with noise disabled) so hours/age and the stable full-condition basis reach both sale tools, and delete the `resaleValueCents × condition × 0.75` branch.
- Set `bookCents` from `fullConditionValueCents(machine)` in `settle_machine_auction` (`machinery-auction.ts:156`) so condition is applied exactly once, and store `purchaseCostCents` on opening-fleet machines (`scenario.ts:355-378`) to remove the ambiguous fallback.
- Add a `machine_age_resale` lifecycle driver that buys used, logs hours, lists and settles with `--seed 1`, publishing hammer/age factors alongside `docs/reference/scripted-year-baseline.json`; assert a high-hour machine realises less than a low-hour control. [[lat.md/validity-evidence#Baselines]]

## Evidence

Source-verified: `machinery.ts:889-894,926-979,982-996,1008-1027,243-255`; `machinery-auction.ts:156-246`; `registry/machinery.ts:18-33,483-577,1346,1431`; `scenario.ts:355-378`; `lifecycle-drivers.ts:985-997`; `tests/unit/engine/machinery-configuration-uptime.test.ts:832-863`. Seed-1 probe was a no-op dispatcher loop and observed no sale; no probe result is fabricated. [[lat.md/events-markets#Markets and prices]]
