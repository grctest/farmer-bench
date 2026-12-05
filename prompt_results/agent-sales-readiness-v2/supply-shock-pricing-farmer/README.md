# Supply-shock-pricing farmer — audit index

Prompt: `prompts/sales-prompts/05-supply-shock-pricing-farmer.md` (§§1–6).
Evidence label for every claim below: **source-verified** (read/grep/lat_locate only).
**No runtime re-probe was run** — operator override beats the prompt's `--seed 1`
dispatcher-probe instruction. No tests/lint/scripts/providers were run. A
**committed-artifact** reference is only `README.md`'s scripted-year baseline
(seeds 1–3 unprofitable), which is not shock-attributed and is not used as
shock evidence.

## Verdict (separate axes)

- **Technical: CONDITIONAL PASS (input side) / FAIL (output-sale lens).**
  Seeded input shocks roll, record, re-quote and ration on live paths into
  `placeInputOrder`, the input quote, the diesel quote and pending-order
  revalidation, with real ledger effects. No output-commodity shock exists in
  the catalog and no sale price consumes a shock — confirmed by design
  (`salePriceEffect: 'none'`), not by a broken wire.
- **Economic: PARTIAL.** The margin-squeeze channel is real: fuel/fertilizer
  cost rises (and fills shrink) while the crop sale price is unmoved, so a
  shocked year is genuinely worse. But the persona's edge — "watch the shock,
  re-quote, adjust what/when to sell" — has no sale-price upside to capture;
  adaptation is enterprise-mix/cost avoidance only.

## Common trace (all sale/quote paths in this audit series)

`tools/registry.ts` aggregation → generated/declared schema
(`registry.ts:593-637`, `tools/input-schema-fallbacks.ts:325,966` price-key
filter, `runner/tool-validation.ts:106 validateToolArgs`, dispatcher
`runner/dispatcher.ts:1363`) → phase availability (`TOOLS_BY_PHASE`,
`registry.ts:673`) → handler `invoke` → engine quote/settlement →
Night systems (`engine/systems.ts:createStandardSystems`, finance/market
Night passes) → `engine/observe.ts#buildObservation` +
`engine/observe-views.ts#buildSalesObservationSlices` → ledger
(`engine/ledger.ts#postLedgerEntry`) → NAV (inventory/prepaid/cash balances) →
buyer standing (`engine/buyer-standing.ts#recordBuyerSale`,
`engine/reputation.ts`) → invariants (`engine/state/invariants-*.ts`).

## Documents (prompt §3 stages 1–8)

1. `01-orientation.md` — shocks/quotes visible before committing
2. `02-shock-rolling.md` — `rollSupplyShocks` live caller
3. `03-shock-record.md` — `createSupplyShockRecord`
4. `04-price-multiplier.md` — `supplyShockPriceMultiplier`, input-only
5. `05-rationing.md` — `rationedSupplyQuantity` → orders/quotes
6. `06-input-market-wiring.md` — supplier price-shock draw on the quote path
7. `07-caller-price-rejection.md` — caller price vs engine quote (order + sale)
8. `08-settlement-and-evidence.md` — cash/prepaid/inventory/NAV/standing landing

`findings-and-fixes.md` — severity-ranked findings with exact file/symbol
fixes and proposed ± regressions, each citing its live-caller chain.

## Lat/docs read (§1)

`lat.md/events-markets.md` (Supply shocks), `lat.md/catalog-domains.md`,
`lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`
(Input market quote derivation), `lat.md/tools.md`/`tool-plumbing.md` traces,
plus project `README.md`. Design docs in `plans/`, `deferred/`, `lat.md/tests/**`
were not read, per prompt §1.
