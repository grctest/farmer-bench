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

