# Stage 3 — RFV test

The pivotal question for this persona: does a paid RFV lab test change the hay sale quote, or is it advisory decoration? **It is book-only decoration for the sale.** The test is live and mutates state — it revalues the held inventory lot's `valueCents` (NAV book value) — but it never writes `testedRfv` onto the inventory lot that `sell_forage` prices, so the settled sale price stays at the flat catalog 18 ¢/kg. This is the central break in the narrow tech tree.

## What works

- `manage_forage action=test` is reachable and calls `testForageLot` (`src/farmbench/tools/registry-work-order-forage.ts:68-78`; `src/farmbench/engine/forage.ts:564-...`), charging `FORAGE_TEST_COST_CENTS` (4,500 ¢) and booking a seeded result after `FORAGE_TEST_TURNAROUND_DAYS` (3 days, `forage-constants.ts:3`). [[lat.md/crops#Forage enterprise]]
- `advanceForageNight` resolves pending tests on the `forage` stream (`forage.ts:356-363`), writes `testedRfv` onto the provenance `ForageLotRecord` (`:381`), and revalues the matching inventory lot's `valueCents` to `held.quantity * (valueCentsPerKg * rfvFactor)` (`:369-380`). That revaluation reaches NAV book value through `computeDetailedNav` / `zone-observability.ts:260`.
- The result is observable via `manage_forage status` (`testedRfv` at `registry-work-order-forage.ts:133`) and pending-test count (`:135-137`).

## What is broken or missing for an AI agent

- **F-01 — tested RFV never reaches the priced object.** `sell_forage` reads `const rfv = (lot as { testedRfv?: number }).testedRfv ?? 100` from the `state.inventory` lot (`markets.ts:1000`). The engine only sets `testedRfv` on the `ForageLotRecord` (`forage.ts:381`) and never on the `hay` inventory lot minted at `:477-500` or updated at `:374-380` (which touches only `valueCents`). Therefore `rfv` is always the default 100 → `rfv/100 = 1.0` → `pricePerKg = catalogPrice` flat. Probe: a lot carrying no inventory `testedRfv` settled at 18 ¢/kg / 1800 ¢; only when the probe injected `testedRfv:150` directly onto the inventory lot did the price move (22 ¢/kg / 2200 ¢). So the test's premium is unreachable through normal play.
- **F-02 — RFV reaches NAV, not cash.** The test revalues `inventory.valueCents` (`forage.ts:374-380`), but `sellSpotLot` computes cash revenue from `priceCentsPerUnit` (the catalog-derived quote), not from book value (`engine/markets.ts:419-427,479-494`). An agent paying 4,500 ¢ per test sees no extra sale cash; only book NAV changes. The test is not a pure no-op, but its revenue effect is zero.
- There is no `RFV → price` reconciliation in the settlement result: `sell_forage` returns `priceCentsPerKg` and `revenueCents` only (`markets.ts:1016-1026`), with no `testedRfv` or premium field, so the agent cannot even audit that the premium was dropped.

## How to fix

- Make the inventory lot the single source of truth: in `testForageLot`'s nightly resolution (`forage.ts:364-382`), also write `testedRfv: resolved.rfv` onto the matching `state.inventory` lot (not just `valueCents`), so `sell_forage`'s `lot.testedRfv` read returns the tested value.
- Add a `testedRfv`/`rfvFactor` field to the `sell_forage` result data (`markets.ts:1016-1026`) so the premium is auditable.
- Add a seeded integration test: test a baled lot, wait past turnaround, sell it, and assert revenue exceeds the flat-catalog baseline by the RFV factor. [[lat.md/validity#Calibration and performance]]

## Evidence

Source-verified: `forage.ts:117,356-382,395-505,564-588`; `forage-constants.ts:3`; `registry-work-order-forage.ts:68-78,133`; `markets.ts:994-1026`; `engine/markets.ts:419-427,479-494`; `zone-observability.ts:260`. Probe (seed 1, `./node_modules/.bin/bun`): `A no-RFV ok:true code:OK priceCentsPerKg:18 revenueCents:1800 callerPriceIgnored:true`; `B inventory-testedRfv=150 ... priceCentsPerKg:22 revenueCents:2200`. The only difference was the probe-injected inventory field that the engine never writes. [[lat.md/crops#Forage enterprise]]
