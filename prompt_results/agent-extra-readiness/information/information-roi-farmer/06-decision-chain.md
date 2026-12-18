# Stage 6 — Decision chain

**Question:** in the paid run, does at least one purchase change a work order, input rate or lot choice versus the baseline?

Docs: `lat.md/scheduler.md#Work orders`, `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/marketing-channels.md`, `lat.md/precision-agronomy.md#Scouting`, `lat.md/land-water.md`.

## What works — three static decision chains

All three are traced file/symbol to a settlement-bound mutation; **no runtime probe was run**.

1. **Sensor → irrigation depth (work-order quantity).**
   `buy_sensor` (`info-economy.ts` L281–L424) → `toSensorState` (`info-records.ts#toSensorState`, accuracy = 1 − noise, L28–L55) → `state.sensors`; Night drift via `src/farmbench/engine/machinery-system.ts` L682 → `advanceSensorDriftNight` (`sensor-irrigation.ts#advanceSensorDriftNight`); then `schedule_irrigation` (`src/farmbench/tools/registry/crop-animal-expansion.ts` ~L292–L343) → `sensorIrrigationAdvice` (`sensor-irrigation.ts#sensorIrrigationAdvice` L239–L268) → `advice.advisedMm` → `createIrrigateWorkOrder` → scheduler. The advice error is `(draw*2−1) * BASE_MOISTURE_ERROR_MM * noise`, so a soil probe (`noiseMultiplier` 0.62) or weather station (0.5) narrows `advisedMm` versus the un-sensored baseline.
2. **Scouting → spray admissibility (work order created vs refused).**
   `scout_field_visit` → `createScoutingRecord` → `toScoutingObservationState(treatment)` → `field.scoutingHistory` → `sprayThresholdBlock` → `spray_field` invoke. The `treatment.treat` boolean flips between `OK` and `BELOW_ACTION_THRESHOLD`. (Caveat: the free `scout_field` can also produce `treatment`; see stage 4.)
3. **Paid advice → lot choice / spot quote (≤1%).**
   `get_advice` (`info-advice.ts` ~L500–L789) posts the fee and stages `makePendingAdviceRequest`; Night caller `finance-system.ts#createFinanceSystem` L185 → `advanceAdviceNight` (`market-advice.ts`) resolves the signal; `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts` ~L700–L715) and `registry-work-orders.ts` ~L991–L1030 call `adviceSaleDecision` / `adviceSalePriceMultiplier` (`market-advice.ts#adviceSalePriceMultiplier` L521–L555), bounded by `ADVICE_SALE_PRICE_CAP_BPS = 100`. Subscription fee waivers and lag reductions (`advisedVisitCostCents`, `advisedLagDays`, `adviceSubscriptionMultiplier`) feed the same read.

## What is broken / missing for an AI agent

- Subscription fidelity reaches the same decisions only through these indirect consumers; `subscriptionNoiseMultiplier` is otherwise published as an advisory `noiseMultiplier` in `buildObservation`'s `info` slice (`settlementInput: false`). There is no tool that reports "this subscription changed my settled CASH/NAV by X".
- Strip-trial information does not join any of these chains (stage 5).
- Because each effect is bounded and the purchase is immediate cost, existence of a chain is not evidence of a positive return; see stages 7–8.

## How to fix

No wiring fix is needed for chains 1–3. The missing piece is measurement: add a fixed-seed A/B that records the work-order/quote deltas and their terminal cash/NAV consequence (stage 8), and surface the winning-variety chain from stage 5.

No runtime probe was run; this stage is source-verified only.
