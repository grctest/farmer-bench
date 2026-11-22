# Stage 5 — Rationing

The agent expects rations to constrain availability and feed a purchase or sale decision. The rationing math and post-shock order revalidation are real for `input_delivery`, but the pass explicitly skips `fuel_delivery`, so the persona's fuel is always delivered in full. An unrelated guard also emits a spurious "rationed by supply shock" notice on unshocked orders, and no rationing can reach a sale decision because the catalog has no output side.

## What works

- `rationedSupplyQuantity` (`src/farmbench/engine/supply-shocks.ts:158-191`) computes availability and shortfall; a committed isolated probe showed 100 L at 50% → 50 L available, 50 L short (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:8`). [[lat.md/events-markets#Supply shocks and competitors]]
- Rationing is applied to input orders in `placeInputOrder` (`src/farmbench/engine/input-market.ts:581-604`), and partial fills are honest (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:87`).
- `revalidateSupplyShockExposure` (`src/farmbench/engine/supply-shocks.ts:350-566`) re-checks already-scheduled orders, issues refunds and notices, and transport/bridge shocks push deliveries and contracts to a reroute date (`:478-558`) — `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:12`.
- `supplyShockRationingPct` (`:129-140`) returns the neutral 100 when no shock is active, which is the correct baseline value.

## What is broken or missing for an AI agent

- **F-04 — fuel rationing never fires.** The rationing pass at `src/farmbench/engine/supply-shocks.ts:385` skips every scheduled order whose `kind !== 'input_delivery'`; fuel orders use `kind: 'fuel_delivery'` (`src/farmbench/tools/registry/machinery-logistics.ts:507`), and `deliverDueFuel` (`src/farmbench/engine/machinery-system.ts:407-483`) settles the full quantity regardless of shocks (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:16`). RationedSupplyQuantity therefore cannot constrain the persona's main input.
- **No rationing in `standard`.** For the same gate as Stages 1–4, `supplyShocks` is absent (`src/farmbench/engine/systems.ts#catalogSystemOptions:68-77`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`), so no availability constraint exists in the scored ruleset.
- **Spurious ETA notice.** `order_input` appends `INPUT_ETA_REVISED` whenever `rationingPct > 0` (`src/farmbench/tools/registry/inputs.ts:255-282`, guard at `:258-260`); with no shocks the neutral value is 100, so the guard is always true and an unshocked seed order reported "Order rationed by supply shock; revised delivery ETA tick 4" (`agent-readiness-v3/seed-supply-refuge-farmer/findings-and-fixes.md:21-27` F-03). The agent cannot trust the rationing signal.
- **F-02 — no sale-side availability effect.** Output commodities are absent from the shock catalog (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:18`), and `supplyShockPriceMultiplier`/`rationedSupplyQuantity` are consumed only by input orders (`agent-readiness-v3/price-forecast-marketer-farmer/stage-5-timing.md:20`), so rationing cannot change *which* enterprise to sell or when.

## How to fix

1. Extend the rationing pass at `src/farmbench/engine/supply-shocks.ts:385` to include `kind: 'fuel_delivery'`, or call `rationedSupplyQuantity` inside `deliverDueFuel` (`machinery-system.ts:407-483`) with a balanced refund for undelivered litres; emit `FUEL_RATIONED` with delivered-vs-ordered litres (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:24`).
2. Change the `inputs.ts:258` guard to `rationingPct < 100` (or `fulfillable < requestedQuantity`) and name the started shock in the notice (`agent-readiness-v3/seed-supply-refuge-farmer/findings-and-fixes.md:27`).
3. Make `rationedSupplyQuantity` substitutes map to a real orderable SKU so a ration event has an actionable reroute (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:28`).
4. For the sales lens, add a bounded output-side availability/multiplier hook in the sale quote path and assert via a seed-1 counterfactual that a shocked sale settles differently (F-02).

## Evidence

Committed source-verified artifacts: `agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:8,16,24`; `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:12,18,28`; `agent-readiness-v3/seed-supply-refuge-farmer/findings-and-fixes.md:21-27`; `agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:87`; `agent-readiness-v3/price-forecast-marketer-farmer/stage-5-timing.md:20`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`. Source symbols: `supply-shocks.ts#rationedSupplyQuantity:158-191,#supplyShockRationingPct:129-140,#revalidateSupplyShockExposure:350-566`, pass at `:385`; `input-market.ts:581-604`; `inputs.ts:255-282`; `machinery-logistics.ts:507`; `machinery-system.ts#deliverDueFuel:407-483`. Runtime seeded probe unavailable (environment EIO), see folder README.
