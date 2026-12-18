# Findings and fixes

Severity: **High** = blocks the loop or mints value; **Medium** = reachable
but wrong, unobservable or half-wired; **Low** = provenance, calibration or
evidence debt.

Verdict: **READY-WITH-GAPS**. The commodity leg is live and settles; the
energy leg is confirmed dead; the reference signal and its calibration have
gaps.

---

## F1 (Medium, confirmed suspect) - The energy leg is structurally dead

**Where:** `src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS`
(line 57), `#macroCouplingReadout` (line 68, hard-codes `energyMovePct: 0` at
line 80), `#macroAdjustedUnitPriceCents` (line 118, `energyMovePct = 0` default
at line 122).

**Live-caller chain:**
`tools/registry/markets.ts#marketsToolEntries` (`get_input_market`) ->
`tools/registry/market-input-quote.ts#inputMarketQuote` ->
`macroAdjustedUnitPriceCents`; `tools/registry/inputs.ts#inputsToolEntries`
(`order_input`) -> `input-market.ts#placeInputOrder` -> the same function;
`engine/scheduler/index.ts` (fuel settlement) -> `engine/machinery.ts#dieselQuoteCentsPerL`
-> the same function.

**Observed:** every caller passes three arguments, so `energyMovePct` is
always `0`; `MarketState` has no energy price series; the catalog's
`correlated_with: ["energy", ...]` has no runtime counterpart. The published
energy betas (`fertilizer` 0.25, `chemical` 0.15, `diesel` 0.6, `feed` 0.05)
multiply zero. Seed-1 dispatcher probe: diesel board `unitPriceCents 122`,
`betaEnergy 0.6`, `energyMovePct 0`; the same quote at a 20% energy move would
be 135c. Diesel, the most energy-exposed input, is effectively commodity-only.

**Fix (choose one, keep default hashes behind an explicit flag):**

1. Add a persisted energy index (for example `energyCentsPerUnit` or a small
   series on `MarketState`), advance it on the evening close from the seeded
   `markets` stream, derive its move like `commodityReferenceMovePct`, and pass
   it at the three call sites; register a calibration band and regenerate the
   reference artifact after review.
2. Or delete the `energy` field from `MACRO_COUPLING_BETAS` and the
   `betaEnergy`/`energyMovePct` readout fields until the ticker exists.

**Evidence:** source-verified (symbols above); probe (dispatch) seed-1
`get_input_market`; pure probe of `macroAdjustedUnitPriceCents(120,'diesel',5,20) = 135`.

---

## F2 (Medium) - "Commodity move" folds the seasonal price path into the beta input

**Where:** `src/farmbench/engine/input-market.ts#commodityReferenceMovePct`
(line 98), called with `pricesCents['corn']` and
`priceProfiles['corn'].basePriceCents` by `#placeInputOrder` (lines 763-770),
`tools/registry/markets.ts` (lines 2040-2047) and
`engine/machinery.ts#dieselQuoteCentsPerL` (lines 1442-1449).

**Live-caller chain:** `engine/market-system.ts#createMarketSystem` ->
`engine/markets.ts#stepMarketPrices` writes `pricesCents` on the evening close,
mean-reverting around `basePriceCents * seasonalMarketFactor(...)`; all three
macro callers compare that close with the raw `basePriceCents`.

**Observed (pure probe, seed 1, corn base 460c):** at day 225 the published
move is **-12.39%** while the market's own deviation from its seasonal target
is only **-3.72%**; the seasonal factor is 0.91 (-9.0%). Across the year the
seasonal factor alone spans **-9.08% (day 229) to +3.35% (day 134)**. The same
distortion prices work-order fuel through `dieselQuoteCentsPerL`, not just
input orders.

**Fix:** in `commodityReferenceMovePct`, compare against
`profile.basePriceCents * seasonalMarketFactor('corn', day, profiles)`, or
return `{ totalPct, seasonalPct, deviationPct }` and publish all three in the
input quote. Because prices change, gate it behind a run-config flag or
calibration band and regenerate `docs/reference/scripted-year-baseline.json`
deliberately.

**Evidence:** source-verified (symbols above); probe (pure) seed-1 365 closes.

---

## F3 (Low) - Coupling anchor is uncalibrated and disagrees with the FSA reference

**Where:** `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`
(line 278, corn 442c) versus
`src/farmbench/engine/input-market.ts#commodityReferenceMovePct` (denominator
`market.priceProfiles['corn'].basePriceCents`, 460c from
`catalog/data/crops/corn.json` via `engine/scenario.ts` lines 643-651, 781).

**Observed:** the FSA table's consumers are program-only
(`engine/fsa.ts` line 100, `engine/programs.ts#FSA_PLC_REFERENCE_CENTS` line
307, `tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS` line 192). No code
joins the two corn references; they differ by 18c (4.1%). The coupling anchor's
provenance is `estimate`/`low` confidence (`catalog/data/crops/corn.json`
`provenance.economics`, projected by `engine/scenario.ts` lines 652-667), while
FSA's is a calibrated 2026 reference.

**Fix:** document the split in `lat.md/enterprise-economics.md` and
`lat.md/catalog-domains.md`, add an advisory readout reporting both, and
optionally a calibration band binding them within a stated tolerance. Do not
switch the coupling to the FSA price without an economic review.

**Evidence:** source-verified (symbols above).

---

## F4 (Low) - Betas are unregistered provisional literals; the catalog's own lag is unmodelled

**Where:** `src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS`
(line 57); `src/farmbench/catalog/data/products/manifest.json`
`price_indices` (lines 16-45) and `unpriced_requirements.input-index-coefficients`
(lines 184-188).

**Observed:** the betas carry only a docstring ("provisional pending external
review") - no source-register row, no provisional-register entry, no calibration
band. The catalog itself says the plans specify "qualitative correlations and a
fertilizer lag, but no numerical index coefficients, volatility, or shock
distributions". The lag is not modelled: coupling applies on the same day's
close with no delay.

**Fix:** register the four beta rows (and the lag, if adopted) with source,
confidence and owner in `catalog/provisional.ts#PROVISIONAL_REGISTER` plus a
band in `validity/calibration.ts#CALIBRATION_BANDS`; either implement the
fertilizer lag as a persisted delayed reference or state explicitly in
`MACRO_COUPLING_BETAS`' doc that no lag is modelled.

**Evidence:** source-verified (symbols above).

---

## F5 (Low) - Readout publishes a beta beside a hard-coded zero move

**Where:** `src/farmbench/engine/input-market.ts#macroCouplingReadout`
(lines 68-82); consumed by `tools/registry/market-input-quote.ts#inputMarketQuote`
(line 198), `input-market.ts#placeInputOrder` (line 1007),
`src/_astro/src/game/input-price-split.ts` (lines 75-92) and
`src/_astro/src/components/game/market-desk.tsx` (lines 1104-1106).

**Observed:** for an indexed product the payload is
`{ betaCommodity: 0.35, betaEnergy: 0.25, energyMovePct: 0 }`, and the web desk
renders `move 0%`. That reads as "the energy index exists and is flat" rather
than "there is no energy index". `betaEnergy` is advertised without any
reachable move authority.

**Fix:** return `energyMovePct: null` with an explicit
`energyIndexUnavailable` reason (or drop the fields per F1 option 2), and have
`input-price-split.ts`/`market-desk.tsx` render "not published" for `null`.

**Evidence:** source-verified (symbols above).

---

## F6 (Low) - No committed evidence isolates the input pass-through

**Where:** `docs/reference/scripted-year-baseline.json` `macro-coupling-farmer`
lens (seed 3, metric cash, `deltaCents: 14952`, `pass: true`);
`src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens`
(lines 718-744) and its call at line 1153; `#SALE_STEPS` (lines 218-230).

**Observed:** the committed lens is `marketLens('macro-coupling-farmer',
'market.corn price', 540, 310, ...)` - it stocks a corn lot, patches the corn
price and runs `sell_spot`. Its declared seam is the corn price and its
recorded metric is the cash from that sale, so it does not isolate beta
pass-through into input quotes. No artifact records an input quote or cost
delta. The macro terms also exist only in the tool
response, not in the ledger memo (`Order input fertilizer-n`) or a NAV bucket,
so ledger-only replay cannot attribute the macro share.

**Fix:** add one input-side lens (quote and buy an indexed input under a high
vs low corn close) or a committed seed-1 probe artifact recording
`{commodityMovePct, unitPriceCents, costCents}`; include the macro terms in the
order's ledger memo or a transcript-retained result field.

**Evidence:** committed-artifact (`scripted-year-baseline.json`),
source-verified (symbols above).

---

## F7 (Low) - Orientation and perception gaps around the macro terms

**Where:** `src/farmbench/engine/observe.ts#Observation` (no commodity board or
input quote; only `marketing` line 2499, `sales` line 2684, `marketReport` line
2982); `tools/registry/market-input-quote.ts#inputMarketQuote` (no reference
commodity/base, no `enablingTool`); `engine/input-market.ts#inputMarketObservation`
(called only from `tools/registry/market-input-read.ts#inputMarketExtras`, never
from `buildObservation`).

**Observed:** the agent must know to call `get_market_prices` and
`get_input_market`; the quote names no reference commodity or base, so
`commodityMovePct` is not decomposable from the response; quote rows carry no
`enablingTool: order_input`; and the seed-shortage alert computed by
`inputMarketObservation` is not in the per-round observation even though
`pendingInputs` is.

**Fix:** publish `commodityReference: 'corn'`, `referencePriceCents`,
`referenceBaseCents` and `seasonalPct` on each quote; add
`enablingTool: 'order_input'`; fold `seedShortageAlerts` into the observation
alerts in `observe-views.ts#buildObservationTail`; add one compact macro line to
the marketing slice.

**Evidence:** source-verified (symbols above).

---

## Non-findings (checked, no defect)

- **Reference is a real close:** `stepMarketPrices` is evening-only, idempotent
  per day, seeded on the `markets` stream, and `marketPrice` (dozens of
  callers) reads the same map.
- **Read/order parity:** seed-1 dispatch probe showed board `59c` = order
  `59c`, `commodityMovePct 19.57`, cost 4,779c.
- **Caller prices rejected:** `priceCents: 1` on `order_input` was echoed as
  `ignoredArgs` and the engine quote settled; `sell_spot` echoes
  `IGNORED_SALE_PRICE_ARGS`.
- **Cash settlement is real and balanced:** 4,779c left cash,
  `prepaid_expenses` debit / `cash` credit, `finance.cashCents` re-derived from
  the ledger; supplier standing moves once per settled order.
- **No orphan helpers:** all four macro symbols have production callers; only
  the `energyMovePct` parameter is dead.
- **`FSA_CALIBRATED_REFERENCE_CENTS` is live** for ARC/PLC readouts and Night
  postings; it is simply outside this coupling.
