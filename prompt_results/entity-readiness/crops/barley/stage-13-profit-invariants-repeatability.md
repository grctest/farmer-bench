# Stage 13 - Profit, invariants and repeatability

**Stage verdict: Partially functional technically; economic viability not established.**
**Evidence basis:** source-only; runtime **not re-probed**. No fixed-seed 365-day run was executed.

## Intended reality

Reconcile a fixed-seed 365-day barley year through seed (90 lb/ac), N at 80 lb/ac, lime, crop protection,
fuel, drying, freight, insurance and hired custom work, then through the graded sale, receivables, inventory
and NAV. The catalog's 95 bu/ac x 450¢/bu (~$427/ac gross) is a stale illustration, not realised revenue.
The malting premium, protein overshoot, moisture dock and storage spoilage must move the realised figure.
Repeat a second season to prove rotation/Fusarium memory, stubble/straw residue and mulch durability, then
prove guard paths fail safely (late planting, protein overshoot, wet harvest, hot bin). Technical support and
economic viability are reported separately.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Revenue reference is an illustration | `catalog/data/crops/barley.json` (`yield_ceiling 95 bu/ac`, `base_price 450¢`, `basis: feed_bid_reference`) | source-verified |
| Costs post through the ledger | seed/fertiliser inventory consumption in `src/farmbench/engine/crop-operations.ts`; scheduler fuel/wear in `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`; drying in `src/farmbench/engine/drying.ts`; freight/handling in `src/farmbench/engine/elevator.ts` | source-verified |
| Graded sale and receivables | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` | source-verified |
| NAV and scoring include crop assets | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` | source-verified |
| Invariants across tick/year | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Rotation/Fusarium memory persists | `history` bounded four seasons in `src/farmbench/engine/field-history.ts`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#refinedRotationQualityFactor` | source-verified |
| Stubble/straw residue durable | harvest residue in `crop-completion-harvest.ts`; `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`; straw lot in inventory | source-verified |
| Mulch bonus durable | `field.lastMulchYearIndex`/`lastMulchDay` persisted, read at the next planting in `src/farmbench/engine/crop-completion.ts` | source-verified |
| Guard paths fail safely | severe moisture refusal (`assertLotSaleable`), DON refusal to sample (`cropQualityRefusal`), protein overshoot -> feed (`maltingBarleyQuality`), hot bin (`siloHeatingRisk`), late planting void (`finalPlantingCoverage`) | source-verified |
| Bankruptcy gate | `src/farmbench/engine/scoring.ts#bankruptcyReason` | source-verified |

## End-to-end trace

- **Public tool/action:** the full season surface: `order_input`, `plant_field`, `fertilise_field`, `spray_field`,
  `harvest_field`, `manage_storage`, `sell_spot`/specialty, `pay_payroll`, `end_day`/`end_phase`.
- **Schema/registration/availability:** registry groups per domain; phase gating through
  `src/farmbench/tools/registry.ts#availableToolsForState`.
- **Handler:** `invokeTool` dispatch; crop handlers as above.
- **Engine mutation:** field, inventory, ledger, finance.
- **Scheduler/Night caller:** `src/farmbench/engine/tick.ts#runTick` orders systems; `createSchedulerSystem`,
  `createMarketSystem`, `createFinanceSystem`.
- **Persisted state/invariants:** full `FarmState`; invariants at each save/check.
- **Observation/alert:** `buildObservation`; alerts and deadlines.
- **Ledger/NAV settlement:** `postLedgerEntry`; NAV from `scoreFarmRun`.

## Discrepancies and limits

- **BAR-01 (High)** caps the malting upside; **BAR-02/BAR-03** distort the quality inputs; **BAR-04/BAR-05**
  under-report or destroy quality. Together they make any economic claim about the malting enterprise
  premature.
- No seed was run, so no profitability, repeatability or terminal-state claim is made. The guard paths are
  source-verified but not runtime-probed.
