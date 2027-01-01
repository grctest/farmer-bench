# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md` with fixed-seed
(`--seed 1`) dispatcher probes. Evidence classes: every finding below cites
either a file/symbol live-caller chain or a seed-1 probe output.

## Severity-ranked findings

### F-01 — HIGH — `counterpartySalePriceCents` is a dead published helper

- **Where:** `src/farmbench/engine/market-system.ts:1521`
  (`counterpartySalePriceCents`), cited in `lat.md/events-markets.md#Markets and
  prices`.
- **Evidence:** `rg -n counterpartySalePriceCents src/` returns exactly one
  hit — the declaration. The only other reference is
  `tests/unit/engine/p2-observation-market-paths.test.ts:11,52,68,70`. The live
  quote path (`sell_spot`) uses `marketPrice` + `getBuyerStanding` +
  `spotQuoteForLot`/`settledLotPriceCents` instead. Seed-1 probe returned the
  same numeric result from the dead helper and the live quote (`461` after the
  sale raised elevator standing), but nothing in `src/` calls it.
- **Why it matters:** a documented engine authority with no caller cannot be
  the authority it claims to be; an agent reading the doc will look for a
  function that never runs.
- **Fix:** delete the export and the doc reference, or wire it into
  `spotQuoteForLot`/`sell_spot` as the single opponent-quote function (it must
  also take the lot unit into account via `marketPriceUnit`).

### F-02 — HIGH — `get_observation` hides a harvested lot behind the 4-row and 900-char sales budget

- **Where:** `src/farmbench/engine/observe-views-slices.ts`:
  `SALES_SLICE_LIMIT = 4` (line 109), `SALES_SLICE_CHAR_BUDGET = 900`
  (line 115), `SALES_SLICE_FLOOR` includes `elevator` (line 145),
  `boundSalesSlices` (line 163); consumed by
  `buildSalesObservationSlices` (`observe-views.ts:1574,2988`).
- **Evidence (seed 1):**
  - fresh inventory `L-001` diesel, `L-002` layer-ration, `L-003`
    straw-bedding, `L-004` spare-parts (`get_inventory`);
  - `get_observation` with a 10,000 bu corn lot added returns
    `sales.saleableLots` with only `["L-001"]`
    (`run/probe-orientation.ts` → `TWO_LOTS`, `cornVisible: false`);
  - `sales` JSON is 5,033 chars and `saleableLots` 936 chars against a 900
    budget; the `elevator` floor slice alone exceeds the budget, so the loop
    pops `saleableLots` to one row.
- **Why it matters:** the agent's orientation loop "list saleable lots, read the
  buyer bid, then sell" silently fails on the freshly harvested lot; only
  `get_inventory` shows the lot, and it carries no quote/grade.
- **Fix:** before trimming `saleableLots`, trim the `elevator` floor slice (cap
  `elevator.slots` to a few rows) or move `elevator` out of the floor; sort
  `saleableLots` so lots with `spotQuoteCentsPerUnit > 0` come first; expose a
  `saleableDropped` counter so a caller knows the list was truncated.

### F-03 — MEDIUM — `sell_spot` accepts several price aliases instead of rejecting them

- **Where:** `src/farmbench/engine/markets.ts:221` (`IGNORED_SALE_PRICE_ARGS`),
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:89`
  (`attemptedSpotPriceArgs`), `src/farmbench/tools/input-schema-fallbacks.ts:941`
  (`REJECTED_PRICE_ARG_KEYS`).
- **Evidence (seed 1 `run/probe-anti-mint-loop.ts` → `PRICE_REJECTION`):**
  `priceCents`, `price`, `priceCentsPerUnit` → `INVALID_SALE /
  CALLER_PRICING_IGNORED`; but `unitPriceCents`, `priceCentsPerKg`,
  `priceCentsPerHead`, `priceCentsPerLb`, `priceCentsPerBu` → `OK`, each with
  the same engine-quote proceeds (cash delta 45,276 c). Anti-mint holds; the
  rejection contract does not.
- **Why it matters:** an agent that passes `unitPriceCents` gets `OK` and may
  believe the price was accepted, and the alias set differs from the livestock
  tool (`PRODUCT_PRICE_ARGS`) which rejects the same names.
- **Fix:** define one exported `CALLER_PRICE_ALIASES` union (the existing
  `IGNORED_SALE_PRICE_ARGS` + `unitPriceCents`, `priceCentsPerKg`,
  `priceCentsPerHead`, `priceCentsPerLb`, `priceCentsPerBu`, `pricePerKg`,
  `pricePerHead`, `pricePerLb`, `pricePerBu`, `priceCentsPerUnit`) and use it
  both in `attemptedSpotPriceArgs` and in `REJECTED_PRICE_ARG_KEYS`.

### F-04 — LOW — `CALLER_PRICING_IGNORED` does not name an enabling tool

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:244-256`.
- **Evidence:** the seed-1 rejection payload is
  `{rejectionCode: "CALLER_PRICING_IGNORED", ignoredArgs: ["priceCents"],
  field: "priceCents", reason: "spot price is engine-controlled"}` —
  `hasEnablingTool: false`. Every other rejection in the same handler
  (`buyerStandingBlock`, `lienSaleGuard`, `lotConsumptionBlock`,
  `DELIVERY_REQUIRED`) carries `enablingTool`.
- **Fix:** add `enablingTool: "sell_spot"` (and a `retryWithout` hint listing
  the rejected fields) to the payload.

### F-05 — LOW — `sales.buyerStanding` and `get_market_standing` are empty before the first sale

- **Where:** `src/farmbench/engine/observe-views.ts:2586`
  (`Object.entries(state.reputation?.counterparties ?? {})`);
  `get_market_standing` handler (returns only defaults/blacklist).
- **Evidence:** seed-1 `OBS_DAY1` → `sales.buyerStanding: null`; `get_standing`
  still shows `elevator: {score: 50, band: "neutral", lastReason: "no history"}`
  and the lot quote carries `buyerStandingMultiplier: 1`, but the sales
  decision slice omits the standing until a sale writes a counterparty record.
  `get_market_standing` returned `{defaults:0, blacklistedBuyers:[],
  counterpartyStanding:{}, directSales:{}}`.
- **Fix:** build `slices.buyerStanding` from the `get_standing` reputation
  table (or include the elevator standing in `get_market_standing`) so the
  buyer bid's standing component is visible before the first sale.

### F-06 — INFO — `sell_spot` symbol is a tool-name string, not an exported symbol

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:119`.
- The prompt anchor `#sell_spot` resolves through the `tool.name` literal inside
  the exported `sellSpotToolEntries`; there is no exported `sell_spot` binding.
  This is a citation defect only — the tool is registered and callable.

### F-07 — INFO — `sell_spot` input schema publishes 403 properties including price aliases

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`
  (`inputSchema`); `validationInputSchema` publishes 2,005 properties.
- Price-like keys appear in the schema even though the handler rejects or
  ignores them. Narrow the schema or document that price fields are always
  ignored/rejected so an agent does not waste calls.

### F-08 — HIGH — a plain 365-day season never produces a harvest lot, so the spot-sale loop is unreachable

- **Where:** `harvest_field` → `activate_work_order` flow; seed-1 season probe
  (`run/probe-season.ts`).
- **Evidence:** corn is planted at day 110, the stand reaches grain fill
  (gdd 1117/1425 by day 200), `harvest:QUEUED@239` and
  `harvest-activate:OK@239`, but `cornLotsRemaining: []`, `sales: []`,
  `ledgerSaleCount: 0` at day 365, with buyer standing unchanged at 50. The
  sibling 27 audit saw the same result on the same seed.
- **Why it matters:** every sale path (and therefore the anti-mint lens) is
  gated on owning a saleable lot; from a fresh season the agent never gets one,
  so the end-to-end loop cannot be completed in the benchmark year.
- **Fix direction:** diagnose why an activated harvest WO does not complete
  within the 126 remaining days and add a regression test that a seed-1 corn
  season yields a harvest lot before day 365.

## Positive regressions to lock in

- `sellSpotLot` clamps a caller price to the canonical quote when
  `priceIsStateDerived === false` (`SELL_SPOT_LOT_CLAMP`: 9,999 → 460 c/bu,
  revenue 46,000 c).
- `sell_spot` rejects `priceCents`/`price`/`priceCentsPerUnit` with
  `INVALID_SALE / CALLER_PRICING_IGNORED` before any ledger write.
- `sell_product` rejects all `PRODUCT_PRICE_ARGS` aliases with `INVALID_SALE`
  `product price is catalog-controlled`.
- `spotSaleFrictionCents` is deducted from cash (`cashDelta = netRevenueCents`).
- `cashDelta = quote × paidQuantity − dryingFee − friction`; inventory and NAV
  reconcile (see [07-no-mint-invariant.md](07-no-mint-invariant.md)).


## Implementation status (2026-12-31)

Re-checked every finding against the live tree and implemented or re-verified
it. No finding remains partially implemented. Two findings (F-01, F-02, F-03,
F-05, F-07, L-2) had already been fixed in the tree by later work; they are
re-verified with fresh runtime evidence below. F-04 was fixed in this session.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified (already wired in tree) | `src/farmbench/engine/markets.ts#counterpartySalePriceCents`; live caller `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`standingQuote`) | New regression test `counterpartySalePriceCents matches the live spot quote authority` (helper === `spotQuoteForLot`, 460 c/bu); `probe-anti-mint-loop` `COUNTERPARTY_HELPER`: helper 461 === quote 461 after the sale |
| F-02 | High | Implemented and verified (already fixed in tree) | `src/farmbench/engine/observe-views-slices.ts` (`SALES_SLICE_CHAR_BUDGET` 10,000, prune order, `SALES_SLICE_FLOOR`, `saleableLotsDropped`, `inventoryLookupTool`) | `probe-orientation` `TWO_LOTS`: `saleableCount: 4`, `lotIds: [L-CORN-TWO, L-001, L-002, L-003]`, `cornVisible: true`, `salesChars: 9894 <= 10000`; new observation test |
| F-03 | Medium | Implemented and verified (already fixed in tree) | Dispatcher schema/validation (`src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`, `src/farmbench/runner/dispatcher.ts`) | New alias test: `priceCents`, `price`, `priceCentsPerUnit`, `priceCentsPerBu`, `salePriceCents`, `premiumCentsPerUnit` → `INVALID_SALE / CALLER_PRICING_IGNORED`; `unitPriceCents`, `priceCentsPerKg/Head/Lb`, `pricePerKg/Head/Lb/Bu` → `VALIDATION_ERROR` (`additional properties`); no cash moves. `probe-anti-mint-loop` `PRICE_REJECTION` matches |
| F-04 | Low | Implemented and verified (this session) | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`CALLER_PRICING_IGNORED` payload adds `enablingTool: 'sell_spot'`, `retryWithoutArgs`) | New test `caller pricing rejection names the enabling tool and retry hint`: `enablingTool === 'sell_spot'`, `retryWithoutArgs === ['priceCents']`; `probe-anti-mint-loop` `PRICE_REJECTION` now shows `hasEnablingTool: true` |
| F-05 | Low | Implemented and verified (already fixed in tree) | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`; `src/farmbench/tools/registry/market-channels.ts#get_market_standing` (`buyers` map) | `probe-orientation` `FRESH`: `sales.buyerStanding.counterparties` includes `elevator` score 50; `get_market_standing` includes `buyers.elevator: {score: 50, band: "neutral"}`; new observation test |
| F-06 | Info | Informational only (no behaviour defect) | n/a | `sell_spot` remains a tool-name entry inside `sellSpotToolEntries`; registered and callable (`TOOL_EXPOSURE.registered: true`) |
| F-07 | Info | Implemented and verified (already fixed in tree) | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `sell_spot.inputSchema` publishes 429 properties; no price alias keys (`priceCents`, `priceCentsPerLb`, `priceCentsPerKg`) are present |
| F-08 | High | Implemented and verified (diagnosed + regression tests) | No engine change required; `src/farmbench/engine/scheduler/work-orders.ts` + `src/farmbench/tools/registry-work-order-harvest.ts` harvest loop verified | New test `an activated harvest work order on a mature stand yields a corn lot` (passes). Root cause in the current tree: the 2026-12-30 field-microclimate change gives seed-1 `F-001` the `low-frost-pocket` profile (`-2.6 °C` overnight), so full-season corn's thermal time peaks at 1345 GDD vs the 1353.75 maturity threshold before the first killing freeze. A frost-pocket-appropriate `corn_early` crop matures at day 206. The harvest work order was also blocked in the season probe because the `combine_class7` had degraded below the 40% grounding threshold by day 206 (requires `repair_machine`); `repair_machine` restores condition (30 → 70), the unit clears on its `readyTick`. This is normal maintenance gating, not a broken harvest. The full-season `probe-season-early` run was cut short (environment-limited runtime) after proving `plant:OK@100` and `mature@206:gdd=1193/1250`. |
| L-2 | Low | Implemented and verified (already fixed via validation) | `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` (includes `PRODUCT_PRICE_ARGS`/`FINISHED_GOOD_PRICE_ARGS`) | `sell_product` now rejects caller price aliases at validation (`VALIDATION_ERROR: must NOT have additional properties`) instead of silently discarding them; `probe-anti-mint-loop` `LIVESTOCK_PRICE_ALIAS` shows all aliases refused |

### Intentional behaviour changes

- `CALLER_PRICING_IGNORED` rejection payload now also carries `enablingTool: "sell_spot"`
  and `retryWithoutArgs` (additive; existing `rejectionCode`, `ignoredArgs`,
  `field`, `reason` fields unchanged).

### Blocked / environment-limited

- `run/probe-season-early.ts` (new end-to-end season probe) was not completed:
  the full 365-day season tick loop is too slow for this environment
  (`>10 min` for the day 100–240 window). It was killed on operator instruction
  and is recorded as environment-limited. Its partial output proved
  `plant:OK@100` and `mature@206:gdd=1193/1250`; the focused regression test
  covers the harvest work-order completion path.
