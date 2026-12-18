# Stage 7 — Decision effect

**Question:** does the fresher, tighter reading change a work order or settled outcome?

## Documented contract

`lat.md/information-programs.md#Sensors and subscriptions`: the compact info slice is "reading material for the next call, never a sale or settlement input" — i.e. the *delivered signal*, not the observation metadata, is the decision input. `lat.md/information-programs.md#Advice and rumours`: "a fresh price signal can move a sell_spot quote only inside the published ADVICE_SALE_PRICE_CAP_BPS band." `lat.md/scheduler.md` / `lat.md/precision-agronomy.md`: scouting gates spray decisions.

## Traced live consumer chains

1. **Price signal → settled sale.** `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` (lines 521–555) reads `signal.observation.value` (which carries the subscription-tightened noise from stage 5) and bounds `drift` to `ADVICE_SALE_PRICE_CAP_BPS`. Its caller `src/farmbench/tools/registry-work-orders.ts` (lines 991–995) resolves `signalRef` via `adviceSaleDecision` before creating an operation work order, and `sell_spot` uses the same decision path (`adviceSaleMemo` at market-advice.ts line 511). A tighter subscribed reading changes the bounded multiplier applied to the sale price — a settled cash outcome.
2. **Weather signal → work-order gate.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (lines 1008–1057) resolves a delivered `storm`/`heat` signal and gates on `weatherSignal.observation.value`: `storm && value >= 1` → `LIGHTNING_WINDOW` refusal; `heat && value >= 32` → `heatRisk`. A `paid_weather_service` + `weather_premium` subscription tightens that value via `adviceSubscriptionMultiplier` → `fidelityMultiplier` → `noise` → `adviceObservation`, so the gate outcome can change.
3. **Scouting value → spray gate.** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` (lines 118–212) reads `latest.treatment.treat` and `latest.pressure` from scouting records; those come from the subscription-tightened `noiseMultiplier` in `info-economy.ts#scout_field_visit` and `field-work.ts#scout_field` (stage 3). A `agronomy_service` subscriber gets a tighter pest/weed/nutrient read, which can flip `BELOW_ACTION_THRESHOLD` vs an allowed spray.
4. **Basis/HTA rails.** `market-advice.ts#adviceBasisLockDecision` / `#adviceHtaDecision` (lines 667–690) consume delivered basis/HTA signal values into contract rails; covered-source subscriptions tighten those values too.

## What works

The paid fidelity is not cosmetic: the tightened numerical reading reaches four live decision consumers (spot-sale price multiplier, storm/heat work-order gate, spray-threshold gate, contract rails), and the reduced lag makes market/agronomy signals available a day earlier via `advanceAdviceNight`.

## What is broken / missing

- **F1 (MEDIUM): the decision seam is unreachable for weather topics bought from any source other than `paid_weather_service`.** Chain: `info-advice.ts#get_advice` → `weather !== null` (weather topic accepted for every source) → `pending === null` (weather topic is not a market topic) → `weatherPending` only when `source.id === 'paid_weather_service'` (666–680) → `staged === null` → response has `decisionUsable: false` and no `signalRef` → `adviceSaleDecision`/work-order gate can never find a delivered signal for that purchase. The changed `read.value` has no decision path. This is the one substantive gap in the "fresher/tighter reading changes a decision" chain.
- No other subscription helper is a dead end: every helper named in `lat.md/information-programs.md#Sensors and subscriptions` has a live caller chain (stages 2–6).

## How to fix

Apply the F1 fix from [05-reading-delivery.md](05-reading-delivery.md): restrict weather topics to `paid_weather_service` up front or stage a weather-topic pending signal for every source, carrying source-specific lag/fee/fidelity so the decision consumer receives a delivered signal.

## Evidence caveat

No runtime probe was run (operator constraint). The consumer chains above are static: handler → `deliveredSignals` store → `adviceSaleDecision` → gate/threshold. A fixed-seed `--seed 1` run would be the confirmatory probe for a numeric before/after delta.
