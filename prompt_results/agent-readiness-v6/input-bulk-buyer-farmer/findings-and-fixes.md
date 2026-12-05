# 65 — Findings and fixes (input bulk-buyer farmer)

Severity per prompt §6. Resolved guards IB-01 (shocks enabled) and IB-02
(carry wired) re-checked source-verified and **not** listed open.

## 65-M1 (Medium, = IB-03) — `chemical_dealer` and `fuel_terminal` publish empty `bulk_discounts`

**Evidence.** `src/farmbench/catalog/data/products/manifest.json:84`
(chemical_dealer `[]`), `:104` (fuel_terminal `[]`); contrast coop `:61-74`.
Products: all crop-protection SKUs default to chemical_dealer
(`catalog/data/products/crop_protection.json`); diesel defaults to
fuel_terminal (`catalog/data/products/fuel.json:11`). Engine:
`tier===undefined → discountCents=0` (`engine/input-market.ts:786-794`).

**Impact.** Default chemical buys never earn bulk pricing; diesel via
`order_input` never does. Chemicals have an undocumented workaround
(`supplier:'coop_standard'` — categories include crop_protection, tiers
exist); diesel-input has none. Persona stage 4 partial.

**Exact fix.** In `manifest.json`, give `chemical_dealer` tiers mirroring
coop (e.g. 10u/400bps, 25u/700bps, 50u/1000bps — calibrate, don't copy
blindly) and `fuel_terminal` tiers aligned with yard-fuel tiers translated
to litres (500L-equivalent units are category sale units — diesel product
unit is L, so 500/1000 minimum_units at 200/500bps), **or** explicitly set
`bulk_discounts` to the coop rows and document supplier choice in
`get_input_market` description. Regenerate catalog hash/goldens via
sanctioned scripts (not in this audit). Also surface in quote when default
supplier has no tiers but an alternate supplier for the category does:
add `alternateSuppliersWithTiers[]` to `inputMarketQuote`
(`tools/registry/market-input-quote.ts:54`).

**Regressions.**
- `+`: order 50 units crop-protection from default supplier → `discountCents>0`
  at published bps on fulfillable qty (see M3 for threshold interaction).
- `-`: order 5 units → `discountCents:0`, full prepaid posted once.

## 65-M2 (Medium, = IB-04) — Energy macro leg never receives a value

**Evidence.** `MACRO_COUPLING_BETAS` diesel energy 0.6 etc.
(`engine/input-market.ts:59-66`); `macroAdjustedUnitPriceCents(…,energyMovePct=0)`
(`:102-107`); all callers omit arg 4: `placeInputOrder:753-757`,
`dieselQuoteCentsPerL` (`engine/machinery.ts:1355-1359`),
`inputMarketQuote` (`tools/registry/market-input-quote.ts:73-77`).
No energy price series exists in `state.market` read paths found.

**Exact fix.** Either wire a real series: derive `energyMovePct` from an
existing persisted index (e.g. diesel catalog price deviation or a market
`energy` profile if present in `state.market.priceProfiles`) and pass it at
all three call sites, publishing `energyMovePct` in quote/order data; or
remove the dead betas/parameter and document commodity-only coupling in
`MACRO_COUPLING_BETAS` docs + lat. Prefer wiring if a series exists;
otherwise honest removal beats a fake signal for a timing persona.

**Regressions.**
- `+`: with energy series +10%, diesel quote moves ≈+6% (beta .6) in both
  `get_input_market` and `refuel` quote, identical cents.
- `-`: absent energy series → quotes unchanged from today, `energyMovePct:0`
  published explicitly (no silent default).

## 65-M3 (Medium, new) — Bulk tier gated on fulfillable qty, so exact-threshold orders earn nothing at neutral standing

**Evidence.** Tier chosen by requested qty (`input-market.ts:652-654`),
discount zeroed when `fulfillable < tier.minimum_units` (`:786-794`);
fulfillable ≈90% at score 50 via `inputAvailability:163-166` +
standing factor `:668-676`. Example arithmetic in 04.

**Exact fix.** Gate discount on **requested** quantity (the buyer's bulk
commitment), computing discount on fulfillable units:
`discountCents = bulkDiscountCents(unit, fulfillable, tier.minimum_units, bps)`
whenever `quantity ≥ tier.minimum_units` (drop the fulfillable gate), or
select tier by fulfillable consistently in quote+order. Keep quote parity:
`inputMarketQuote` tier selection (`market-input-quote.ts:89-100`) must use
the same basis. Simplest correct: tier by requested, discount on fulfilled.

**Regressions.**
- `+`: neutral farm orders exactly 25 coop units → fulfillable 23,
  `discountCents = round(unit×23×7%) > 0`, code `PARTIAL_FILL`.
- `-`: orders 24 units → no tier (24<25), `discountCents:0`.

## 65-M4 (Medium, new) — Three diesel price paths diverge (floor, tiers, grade)

**Evidence.**
1. Yard delivery: `fuelDeliveryCostCents` floors base at 120c/L
   (`engine/fuel-pricing.ts:52`); tiers 2%/5% (`:15-18`).
2. Pump: `fill×(dieselQuote+premium)` no floor, no tier
   (`machinery-logistics.ts:858-859`).
3. `order_input` diesel: macro/shock price, **no floor, no tiers**
   (fuel_terminal `[]`, M1), standing fill ~90%.
Grade: yard restock ignores `grade` (03, `machinery-logistics.ts:800-802,1306`).

**Exact fix.** Single diesel pricing owner: make `fuelDeliveryCostCents`
not floor when a live quote exists (floor only the no-quote fallback
default parameter), publish `dieselQuoteCentsPerL` + floor-applied flag in
refuel results; give `order_input` diesel the same tier table as yard fuel
via M1 fix; thread `grade` through `orderYardFuel`→`scheduleFuelDelivery`
(stamp lot `fuelGrade`, result echoes requested grade).

**Regressions.**
- `+`: macro dip to 100c/L (shock-free) → yard delivery, pump-minus-premium,
  and order_input diesel all quote 100c/L base; 1,000L yard order earns 5%.
- `-`: winter-grade yard restock of 500L → scheduled lot carries
  `fuelGrade:'winter'`, result `grade:'winter'` (today: summer).

## 65-M5 (Medium, = IB-05) — Prepaid scheduled deliveries invisible in payable wall

**Evidence.** `PAYABLE_SCHEDULED_KINDS` (`engine/finance/obligations-night.ts:51-56`)
excludes `input_delivery`/`fuel_delivery`; loop skips them (`:110-111`).
Prepaid nature: cash debited at order (`input-market.ts:903-915`,
`machinery-logistics.ts:1191-1203`) — including them as payables would
double-count.

**Exact fix.** In `upcomingObligationItems`, add a separate
`prepaidScheduled` array (id, kind, productId, quantity, due*, amountCents,
`prepaid:true`) for `input_delivery`+`fuel_delivery`, excluded from
`totalCents`; surface via `get_upcoming_obligations` and observation
cash-flow view alongside existing `pendingInputs`. Do **not** add the kinds
to `PAYABLE_SCHEDULED_KINDS` totals.

**Regressions.**
- `+`: after ordering inputs, wall report lists the delivery in
  `prepaidScheduled` with ETA; payable `totalCents` unchanged (no double count).
- `-`: after delivery morning tick, item leaves `prepaidScheduled`; cash
  unchanged by reporting (read-only report).

## 65-L1 (Low) — `pendingInputs` omits fuel; no single tank-position read

**Evidence.** `observe-views.ts:2896-2908` filters only `input_delivery`;
yard position requires assembling inventory+scheduled+machine fields.

**Exact fix.** Extend pendingInputs projection (or add `pendingFuel`) to
include `fuel_delivery` with litres/due; add `yardDieselOnHandL /
yardIncomingL / yardHeadroomL` to `get_input_market` extras
(`market-input-read.ts`) using `yardDieselLitres/pendingFuelLitres` logic
(machinery-logistics.ts:1086-1101, move/share helper to engine).

**Regressions.** `+`: yard order placed → observation shows fuel pending +
headroom 2000−onHand−incoming. `-`: delivered fuel lot → pending fuel clears, onHand rises by litres.

## 65-L2 (Low) — Same-day seeded strike/shock draws shared across retries

Same mechanism as 64-L2 (`input-market.ts:690-696,763-769`).
**Fix:** key draws by order id (post-mint) or echo draw coordinate in result
data. **Regressions:** `+` two same-day orders documented deterministic;
`-` post-fix second order independent draw with coordinate in data.

## 65-L3 (Low) — Inventory carry is shock-broad and silent

**Evidence.** `finance-system.ts:72-87`: any active shock → charge on every
lot; no notice/alert field; memo only in ledger.

**Exact fix.** Scope lots to shocked categories when records carry category
(`record.category`), and emit a once-per-night notice
`INVENTORY_CARRY` + observation field (tonight's carry cents) in finance
Night pass. **Regressions:** `+` fuel shock active → only fuel lots charged,
notice present, cash −carry once. `-` no active shock → zero carry, no notice (today's behaviour preserved).
