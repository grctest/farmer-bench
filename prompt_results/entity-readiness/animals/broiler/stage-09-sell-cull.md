# Stage 09 — When to sell, and price by quality

## Scope

The sale is the moment value exists: sell at the right live weight (~3.5 kg / ~63 d) to realize the 130¢/lb meat-chicken price; sell too early and the lb yield is far lower, sell too late and feed cost eats the margin. Verify `livestockSaleGate` and `cullClassForHerd` gate a batch sale on maturity and health, that a downgrade (poor condition, disease, withdrawal) actually reduces price, that no caller can override weight, grade or price, and that `live_sale_only` is enforced so an unrealized batch never inflates NAV (see F-01 in stage 08), and that settlement posts cash once through the ledger.

**Stage verdict: partially functional (source-verified).** The gate, grade-derived pricing, live-vs-processing split and settlement are real and non-overridable; the late-sale dock is missing on the live-head outlet and the broiler cull class is not priced; the `live_sale_only` NAV violation is recorded under F-01.

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Sale gate on every outlet | `manage_livestock action=sell`, `send_to_processing`, `process_livestock`, `process_animal`, `cull_livestock` | `livestockSaleGate` | validates quarantine, withdrawal, deadstock, certificate, broiler maturity | specific rejection codes + enabling tool | none on reject | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Maturity gate (broiler) | processing outlets (no `allowImmatureLiveSale`) | `livestockSaleGate` | `ageDays >= 49` and `weight >= 3.15 kg`; else `IMMATURE_BATCH` | `maturityDaysRemaining`, `maturityWeightKgRemaining` | none | `#BROILER_MIN_MARKET_DAYS`, `#BROILER_LATE_SALE_AFTER_DAYS` | source-verified |
| Live-head outlet may sell immature at current value | `manage_livestock action=sell` | `liveHeadSaleGateBlock` passes `allowImmatureLiveSale: true` | quote = `cullQuoteForHerd` at current weight | `carcassLb` in quote | proceeds to cash | `registry-livestock.ts#liveHeadSaleGateBlock`, `#cullQuoteForHerd` | source-verified |
| Cull class from state | `manage_livestock action=sell` quote | `cullClassForHerd` | broiler: `ready` if weight ≥ 85% of 3.5 kg and not sick; else `not_ready` | `reason` | price via `cullPriceCurve` | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Due-time price by grade | `send_to_processing` | `meatChickenGrade` + `livestockProductLotAmounts` | grade A/B/C/processing | grade in result | `GRADE_DISCOUNTS` | `livestock-processing.ts#meatChickenGrade`, `grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |
| Late-sale dock | `send_to_processing`, `process_livestock`, `process_animal` | `applyLateSaleDiscountCents` | age > 77 d -> 5% dock | `lateSaleFeedWaste` in result | payout cut | `livestock-processing.ts#PROCESSOR_LATE_SALE_DISCOUNT_SHARE` | source-verified |
| Live-head late-sale dock | `manage_livestock action=sell` | — | **absent** — live gate does not read `lateSaleFeedWaste` | none | no 5% dock | `registry-livestock.ts` | source-verified (negative) |
| Caller cannot set price/weight/grade | all outlets | handlers | `priceCentsPerHead`/`priceCentsPerKg`/`grade`/`avgWeightKg` are ignored (echoed in `ignoredArgs`/`ignoredPriceArgs`); cull class can only self-discount | `ignoredArgs` | n/a | `registry-livestock.ts` L2792–2865, `markets.ts` `ignoredArgs` | source-verified |
| No caller weight for unweighed broiler | `send_to_processing` | `avgWeightKg = herd.avgWeightKg ?? animalSpec.weight_kg` | broiler with no weight -> `VALIDATION_ERROR` naming `run_weigh_session` | `enablingTool` | none | `markets.ts` L2100–2120 | source-verified |
| Receivable booked and collected once | `send_to_processing` -> `get_finance` | `settleDueProcessing` | scheduled `processing` item; cash on due day | `get_notices`, `get_observation` | `livestockSaleBookValueEntries` (proceeds to `receivables`), then cash; missed-pickup one-key write-off | `src/farmbench/engine/market-system.ts#settleDueProcessing`, `#settleProcessingItems` | source-verified |
| Live sale cash posted once | `manage_livestock action=sell` | `sell` | `removeHeadAndValue`, movement `sale` | result | ledger cash/revenue commission/transport | `registry-livestock.ts` | source-verified |
| Mature weight cap at 3.5 kg | tick | `finalizeHerdTick` `min(cap, weight + gain)` | weight stops at 3.5 kg after ~58 d; feeding continues | `get_herd_status` | feed cost grows | `livestock.ts#CALIBRATED_CAP_WEIGHT_KG` | source-verified |

## Trace

- **Exposed:** `send_to_processing` (markets, M/A/E), `manage_livestock action=sell` (livestock, M/A/E), `process_livestock` and `process_animal`; `get_livestock_guide` and `get_herd_status` publish the quote (`carcassLb`) and cull class.
- **Reachable:** the opening farm has no livestock domain; once a broiler herd exists, `manage_livestock action=sell` is exposed and `send_to_processing` is available. There is no hidden state: the gate reads `state.clock`, persisted treatments/disease, and the herd's persisted weight/age.
- **Executed:** the outlet handlers call the one gate and then mutate head/value through `removeHeadAndValue`; the processing outlet books a receivable into `scheduled` and the Night `settleDueProcessing` collects it.
- **Effective:** the payout is a function of persisted weight, health, welfare, grade, transport condition, processor standing and late-sale threshold. A caller's weight/grade/price is ignored. The live-head quote is a cull quote (206 c/kg live) so a sale there realises less than processing (130 c/lb × 0.72 dressing ≈ 287 c/kg live), which is economically consistent.
- **Observable and recoverable:** `IMMATURE_BATCH` returns both remainders; `poultry:late-sale` names `send_to_processing`; `poultryNextActions` prompts the finished sale; a rejected sale leaves state untouched.
- **Settled and durable:** head/value are removed once; the receivable is posted once at send and collected at Night; the scheduled item is filtered out after settlement; the missed-pickup write-off is keyed once.
- **Repeatable:** the same gate and quote run for every batch and every outlet.

## Findings

- **F-05 (Medium):** `cullQuoteForHerd`/`liveSaleListedPriceCentsPerHead` does not fall back to `weightAtAgeKg` for an unweighed broiler herd; the quote falls back to the 2 kg `DEFAULT_CULL_WEIGHT_KG` weight and the `not_ready` months-late discount (10 → 0.5 multiplier). A fresh day-old batch quotes ~165 c/head. Fix: thread `weightAtAgeKg(herd.speciesId, herd.daysSinceBirth ?? 0)` into the listed-price fallback (and `cullClassForHerd`'s weight), matching the sale gate at `livestock-sale-gate.ts:783`.
- **F-06 (Low):** `cullPriceCurve` (livestock-ration.ts:1452) only recognizes `aged_sow|dairy_cow|open_cow|spent_hen|lame_ewe`; `ready`/`not_ready` from `cullClassForHerd` collapse to `prime`, so only `monthsLate` discounts a broiler. Because disease/quarantine blocks the sale through `livestockSaleGate` and low weight already yields lateness, this is a pricing-label dead end rather than an exploit.
- **F-11 (Low):** the live-head outlet does not apply the `PROCESSOR_LATE_SALE_DISCOUNT_SHARE` late-sale dock; only the three processing outlets do. The prompt says every outlet should apply the same dock. Fix: read `gate.lateSaleFeedWaste` in the live sell handler and call `applyLateSaleDiscountCents`, or document why the live quote is exempt.

## Regression scenarios

- **Positive:** 3.5 kg, 100 health, welfare 80 flock at day 63 -> `send_to_processing` succeeds; grade A, payout = 3.5 × 0.72 × 2.2046 × 130 × 1.08(welfare) ≈ 780 c/head; `settleDueProcessing` collects the receivable on the pickup day.
- **Negative:** day 20 -> `IMMATURE_BATCH`; withdrawn -> `WITHDRAWAL_BLOCKED`; day 80 -> 5% dock on processing; a caller-supplied `priceCentsPerKg: 9999` is ignored; `manage_livestock action=sell` on a day-0 batch quotes the age-curve weight, not 2 kg (fails today -> F-05).
