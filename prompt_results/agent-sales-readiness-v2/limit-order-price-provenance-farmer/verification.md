# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree with source inspection and fixed-seed `--seed 1` in-memory dispatcher probes. No live model provider was invoked.

## Source anchors

| Anchor | File present | Symbol present | Exported | Evidence class |
|---|---|---|---|---|
| `src/farmbench/tools/registry/markets.ts#place_limit_order` | yes | yes | no (tool entry) | source-verified + runtime-probed |
| `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` | yes | yes | yes | source-verified |
| `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS` | yes | yes | no | source-verified + runtime-probed |

## Runtime probes (`--seed 1`)

These probes were run with Bun from the repository root and used `createRun({ seed: '1' })`, `createSession`, and `invokeTool`; nothing was persisted.

1. **Orientation** (`probe-limit-4.ts`):
   - tools expose `place_limit_order`, `cancel_limit_order`, `amend_limit_order`;
   - `get_observation` does not mention `limit_order` before an order is parked;
   - `get_market_prices` exposes `basePricesCents.corn = 460` and `priceProvenance.corn.sourceId = "catalog:corn#provenance.economics"`.
2. **Placement** (`probe-limit-5.ts`):
   - `place_limit_order` with a lot, product, quantity, threshold and expiry returns `OK`, `cashEffectCents: 0`, `status: "resting"`;
   - order with no lot/product returns `VALIDATION_ERROR`;
   - order with no quantity returns `VALIDATION_ERROR`.
3. **Fill and settlement** (`probe-limit-evidence.ts`):
   - injected corn lot `L-000-CORN` (1,000 bu, 460c);
   - placed limit `priceCents: 1`, `expiresDay: 365`;
   - after advancing to day 2 morning (the Night tick), notice `NOTICE-LIMIT-FILLED-SCHED-0-1-0001` (`LIMIT_ORDER_FILLED`) appeared;
   - ledger: cash debit 460,000 / crop_sales credit 460,000, marketing debit 1,150 / cash credit 1,150;
   - cash 10,000,000 -> 10,318,197 (including Night outflows); receivables 0 -> 0; elevator standing 50 -> 52; corn quantity 1,000 -> 0;
   - NAV 22,597,700 -> 22,512,271 (dominated by unrelated Night lease/upkeep costs).
4. **Provenance registers** (`probe-prov.ts`):
   - `catalogProvenanceRegister({ limit: 500 })` -> `{total: 103, sourced: 17, decision: 2, provisional: 84, untagged: 0}`;
   - zero `SOURCE_REGISTER` or `PROVISIONAL_REGISTER` rows match crop base-price IDs;
   - `marketPriceProvenance(createMarketState(), 'corn')` returns `code-literal:markets.ts#BASE_PRICES_CENTS` because the empty state has no catalog provenance.
5. **Scripted scenario** (`probe-scripted-limit.ts`):
   - `runSalesMechanicScenario('limit_order_fill', '1')` returns `toolCodes: [{ tool: 'place_limit_order', code: 'VALIDATION_ERROR' }]` and `targetValueFlowCents: 0`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/catalog-domains.md` | yes |
| `lat.md/validity.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/marketing-channels.md` | yes |

## Limitations

- A full 365-day simulation sweep was not executed; the 365-day horizon is defined by `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` / `#TICKS_PER_CROP_YEAR`, and the seed-1 fill was verified at day 1 Night in that fixed-seed world. The full-year verification gap is recorded in [08-settlement-and-evidence.md](08-settlement-and-evidence.md) and [findings-and-fixes.md](findings-and-fixes.md).
- The probes injected a synthetic harvested corn lot into in-memory state so the limit-order path could be isolated; they did not run agronomy to produce the lot.

## Summary

- Anchors checked: 10
- Missing anchors: 0
- Runtime probes run: 5
- Fixed-seed fill with real cash and standing: **yes**
- Crop base prices backed by `SOURCE_REGISTER`/`PROVISIONAL_REGISTER`: **no**
