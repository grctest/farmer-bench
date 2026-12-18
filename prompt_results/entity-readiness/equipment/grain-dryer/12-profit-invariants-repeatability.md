# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — **source-verified** arithmetic; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `manage_storage`, `refuel_dryer`, `buy_automation`, `set_automation`, `sell_spot`, `scoreFarmRun` are exposed; dryer acquisition/disposal tools are not. |
| Reachable | FAIL for asset | The dryer asset and controller path cannot be reached in a fresh run (GD-06/GD-CTRL). |
| Executed | PARTIAL | Manual `dry_batch` loop executes; Night controller idles; no year-boundary dryer persistence because the asset is never created. |
| Effective | PARTIAL | Grain quality/price effects are live; dryer capital/fuel liability effects are absent from scoring. |
| Observable and recoverable | PARTIAL | Generic grain notices exist; no dryer/batch observation. |
| Settled and durable | PARTIAL | Batch/ledger once keys and `assertStateInvariants` make the *manual* batch durable across ticks; the asset does not persist because it does not exist. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed 365-day run; profitability cannot be inferred from reference artifacts or one seed. |

## Reconciliation (source-derived arithmetic, not a run)

- **Acquisition/hire.** No dryer acquisition cost can be posted (GD-06). The only priced dryer-adjacent capital is `buy_automation` for `grain_dryer_controller` (900,000c capital, 70,000c/yr maintenance, `automation-profiles.ts#118-128`), which idles without a dryer (GD-CTRL).
- **Fuel at calibrated band.** `estimateDrying`/`dryerBatchFuelGallons` use 0.02 gal/bu/point (midpoint of 0.018–0.022, `calibrated-livestock.ts#668/#688-697`); `dryerFuelCostCents` prices whole litres via `fuelDeliveryCostCents` (catalog diesel base + 15 c/L delivery + bulk tier). For a 25-point dry of 5,000 bu: `5,000 × 25 × 0.02 = 2,500 gal ≈ 9,464 L` — bounded by `MAX_DRYER_BUSHELS_PER_CALL` (5,000 bu) and one 10 h window. This is arithmetic, not a settled run.
- **Operator hours.** `planDryerBatch` derives hours from `acceptedBu / capacity`; `lat.md/machinery-labor.md#47` caps owner hours at 10 h sustainable / 12 h hard, so a full 5,000 bu batch at 500 bu/h consumes the whole owner window. No dryer-specific work order binds an operator (stage 6).
- **Service/repair.** `DRYER_SERVICE_COST_CENTS = 15,000` exists but is never posted (GD-RECOVERY/GD-WEATHER).
- **Shrink/heat/wet spoilage.** `estimateDrying` conserves dry matter with shrink; heat damage >60 °C docks value on the public path; `advanceWetHoldingClocks` + Night shrink price delay. These are live mechanics.
- **Commercial alternative.** `commercialDryingFeeCents` (`drying.ts#2012-2037`) is live at elevator settlement (`market-system.ts#1654-1661`) using the catalog `elevator_drying_fee_cents_per_bu_per_point` band via `commercialScheduleFromFeeBand` (#2045+); `DRYER_OVERFLOW_COMMERCIAL_SCHEDULE` (`infrastructure-assets.ts#2476`) is only used by the dead `dryerServiceAdjustedBatch`.
- **Grade premium.** `effectiveGradeForLot` + `settledLotPriceCents` + `GRADE_DISCOUNTS` price the persisted grade; no caller price can mint premium (`lat.md/crops.md#213-215`).
- **Second season.** Catalog constants and `dryingBatches` are durable in state, but a second season cannot "own" a dryer because acquisition/resale/NAV are absent; controller rules could persist via `set_automation`, but execution remains `AUTOMATION_NO_DRYER`.
- **Guard paths.** Full bin and double-claim fail safely (stage 11); no fuel, overheat, calibration and broken dryer do not (stages 4, 6, 11).

## Invariant / durability evidence

- `runTick` (`tick.ts#83-120`) advances the clock, runs systems in canonical order, and calls `assertSummaryInvariants` plus `assertStateInvariants` (#109/#117).
- `assertStateInvariants` (`invariants.ts#127-236`) validates drying batches and the dryer asset when present; `assertDryingBatchState` rejects duplicate ids/missing lots/impossible status.
- `invokeTool` (`dispatcher.ts#1618-1625`) runs the same invariant hub on post-invoke state, so a rejected tool cannot commit corrupt batch state.
- `postLedgerEntry`/`postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` (`ledger.ts`) make fuel/fee postings single-shot; `scoreFarmRun` (`scoring.ts#1291`) computes NAV **without** any dryer bucket.

## Verdict rationale

- **Technical support: partially supported.** The manual wet-lot → safe-storage loop is source-wired and invariant-guarded, but the dry *asset*, its automation, wear, repair, weather exposure and NAV are not.
- **Economic viability: not established and not verifiable here.** No dryer acquisition cost or residual enters NAV; no fixed-seed 365-day run was executed; the optional dispatcher probe was not authorized. Neither the scripted reference nor a single seed can prove dryer profitability, and the source-only audit cannot claim runtime success.

Back to the [pack index](../README.md).
