# Stage 08 — Products and quality grading

## Scope

Products are meat-chicken and manure; value is referenced at 130¢/lb but realized only at a live or processing sale (`live_sale_only`), never as daily accrual. Verify no daily NAV gain is posted for a growing batch, that live weight converts to carcass/ lb at sale, that `processorDeliveryAcceptance` assigns a grade from persisted weight and health (not a caller label), that a heat-stressed, diseased or withdrawn batch cannot ship as a premium carcass, and that every outlet applies the same grade and dock.

**Stage verdict: not fully functional (source-verified).** Grading and carcass conversion are state-derived and consistent across outlets, but the `live_sale_only` NAV contract is violated for a growing broiler herd (**F-01**), and the unweighed sale quote has a default-weight defect (**F-05**).

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Broiler daily flow is `live_sale_only` | n/a | `enterpriseDailyOutput` | returns unit `live_sale_only`, unitsPerDay 0 | `herdObservation.dailyOutput` (catalogue-reference, advisory) | no daily accrual | `src/farmbench/engine/livestock-depth.ts#enterpriseDailyOutput` | source-verified |
| Growing batch does not gain NAV | `get_nav_breakdown`, `get_observation` | `scoreFarmRun` -> `livestockNavValueCents` | `herdConditionCents = livestockNavValueCents(herd, openingHerd) - herd.valueCents` | `environmentalQuality.herdConditionCents` | **added at par to holding NAV** | `src/farmbench/engine/scoring.ts` L697–707, L1027; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` | source-verified (fails) |
| `valueCents` does not appreciate on its own | tick | `settleHerdBookValue` | write-down only (`min(advanced.valueCents, herdValueAfterMortality(...))`) | `get_herd_status` | purchase cost 400¢/head | `src/farmbench/engine/livestock.ts#settleHerdBookValue` | source-verified |
| Live weight → carcass lb | `send_to_processing`, `process_livestock`, `process_animal` | `livestockProductLotAmounts` | `carcassWeightLb(head, kg, 0.72)` at 130¢/lb | `get_inventory` lot `quantity`/`valueCents` | lot book value at processing | `src/farmbench/engine/livestock-processing.ts#MEAT_DRESSING_SHARE` (broiler 0.72), `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` | source-verified |
| Grade derived from persisted state | `send_to_processing`, `process_livestock`, `process_animal` | `meatChickenGrade` | `avgWeightKg`, `healthPct`, `welfareScore`, disease/quarantine, `feedConversionRatio`; caller `grade` ignored | `grade` in result; lot `processingQuality` | `GRADE_DISCOUNTS` A 0, B 0.10, C 0.28, processing 0.60 | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` | source-verified |
| Wire weight/grade bounds | same | `processorWeightBounds` | min 0.6×3.5=2.1 kg, max 1.4×3.5=4.9 kg for broiler (catalog has no weight_kg) | `underweight`/`overweight` reasons | n/a | `src/farmbench/engine/livestock-processing.ts#processorWeightBounds` | source-verified |
| Processor delivery gate | `send_to_processing` | `processorDeliveryAcceptance` | clinicalSick, quarantined, withdrawalActive, welfare floor, weight bounds, capacity | `DELIVERY_REJECTED` + reasons | none on reject | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | source-verified |
| Withdrawn/diseased cannot ship premium | all outlets | shared `livestockSaleGate` + `meatChickenGrade` | withdrawal/quarantine block before grade; disease -> `processing` grade (0.60) | gate codes; grade | payout reduced | `livestock-sale-gate.ts`, `meatChickenGrade` | source-verified |
| Same grade/dock on every outlet | `send_to_processing`, `process_livestock`, `process_animal` | same `meatChickenGrade` + `livestockProductLotAmounts` + `applyLateSaleDiscountCents` | grade from persisted state | same grade field | 5% late-sale dock on all three | `markets.ts:2170–2180`, `registry-livestock-depth.ts:638`, `animal-care.ts:1409–1455` | source-verified |
| No caller override of weight/grade/price | same | handlers | `ignoredArgs` echo `avgWeightKg`, `weightKg`, `grade`, `gradeMultiplier`, `priceCents…` | `ignoredArgs` in result | n/a | `markets.ts` `ignoredArgs`, `animal-care.ts` | source-verified |
| Manure is the second product | tick | `updateLivestock` | `herd.manureKg += head * 0.03/4` | `get_herd_status` | handling wage | `src/farmbench/engine/livestock-tick.ts` L1665, `livestock.ts#updateLivestock` | source-verified |

## Trace

- **Exposed:** `send_to_processing` (markets, M/A/E), `process_livestock` (live-stock depth), `process_animal` (animal care) and `sell_product` (livestock product outlet) all read the same grade helpers.
- **Reachable:** `send_to_processing` is in the `markets` domain and is exposed on the opening farm; it passes `headCount`, optional `herdId`/`pickupDay`, and refuses a missing carcass weight for broiler (`VALIDATION_ERROR` with `run_weigh_session`). Every outlet passes the single `livestockSaleGate`.
- **Executed:** `send_to_processing` validates the herd, gate, capacity slot, grade, transport, welfare, standing; it removes head (`removeHeadAndValue`), builds a `processing` scheduled item with a receivable, and posts `livestockSaleBookValueEntries` (proceeds to `receivables`). `process_*` mints a `meat-chicken` inventory lot at the grade-derived value.
- **Effective:** grade changes the real payout through `GRADE_DISCOUNTS`; the `avgWeightKg` conversion uses the species dressing share 0.72; the late-sale dock applies on the three meat outlets; `avgWeightKg` is required for a broiler carcass delivery (no fabricated weight).
- **Observable and recoverable:** `DELIVERY_REJECTED` carries reasons; `NO_DELIVERY_SLOT`, `IMMATURE_BATCH`, `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK` carry enabling tools; `get_herd_status` shows weight and welfare; `processingQuality` is stamped on the minted lot.
- **Settled and durable:** the receivable is booked once at send; `settleDueProcessing` collects it to cash on the due day; the missed-pickup shortfall is written off once under `PROCESSING-MISSED-PICKUP:${item.id}`; `livestock` book value is written off with the removed head.
- **Repeatable:** a second batch goes through the identical grade and settlement path; no batch-specific state is consumed.
- **Fails:** NAV for a growing broiler batch is marked to a live cull quote (`noOpeningHerdNavCents`) because an opening-state broiler herd does not exist; see F-01.

## Findings

- **F-01 (High):** a growing purchased broiler herd is valued for NAV by `livestockNavValueCents` -> `noOpeningHerdNavCents` (a live cull quote × health × maturity). Since the opening scenario contains only layer `H-001`, every broiler batch has `openingHerd === undefined`. At 3.5 kg `defaultCullPriceCentsPerHead` = 206 c/kg × 3.5 × 0.8(condition 3) = 577 c/head vs 400 c/head book, so `herdConditionCents` = +177 c/head is added to the holding NAV before any sale. This contradicts `live_sale_only` and the prompt's "no daily NAV gain". Forced-liquidation NAV excludes the `environmentalQuality` overlay (haircut 0), so only the holding NAV/scored basis is affected. Fix: return `valueCents` (cost) from `livestockNavValueCents` for `live_sale_only` species, or gate `noOpeningHerdNavCents` to breeding herds; add tests.
- **F-05 (Medium):** the live-sale quote (`cullQuoteForHerd` -> `liveSaleListedPriceCentsPerHead`) does not use `weightAtAgeKg` when a broiler herd has no `avgWeightKg`; it falls back to `DEFAULT_CULL_WEIGHT_KG.broiler = 2` kg and `cullClassForHerd`'s `not_ready` lateness (10 months) halves it. A day-old purchased batch therefore quotes ~165 c/head instead of the day-zero value. This is economically safe (below cost) but violates the "sell at current live weight" doctrine and mismatches the sale gate's own `weightAtAgeKg` fallback.

## Regression scenarios

- **Positive:** buy 2,500 broilers, grow to 3.5 kg, `send_to_processing {species:'broiler', headCount:2500}` -> grade from state, payout = 3.5 × 0.72 × 2.2046 lb × 130 × grade × welfare multiplier.
- **Negative:** a quarantined or withdrawn batch -> `QUARANTINE_BLOCK`/`WITHDRAWAL_BLOCKED` before any cash; `send_to_processing` with a caller `grade:'A'` on a low-welfare batch -> `ignoredArgs:['grade']` and grade B/C/processing persists; after buying 2,500 broilers at 400 c/head and ticking 60 days, `get_nav_breakdown.herdConditionCents` must be 0 (fails today -> F-01).
