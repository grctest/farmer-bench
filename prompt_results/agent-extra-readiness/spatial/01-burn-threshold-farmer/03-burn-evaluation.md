# Stage 3 — Burn evaluation

Question: drive `burnFactorsForSoil` with a half-covered, over-rate pass — do per-cell burns fire at the same severity as the scalar path, or get mean-diluted across unworked cells?

## The question is answered twice: at the function and at the dispatcher

### Function-level (probe 2 and probe 3)

`burnFactorsForSoil` (`spatial-nutrients-spray-health.ts:259`) is a pure function of one cell's N/P/K and the crop's full-season totals. Probe 2 confirms the trigger is exact and the curve is clamped at the documented floors (N 0.3, P/K 0.7) and that the P/K floor requires `soil > 1500 kg/ha`.

Probe 3 compares the two readings of the same half-field over-application (500 lb/ac N on Z-01 of a 40-acre field, corn demand 283.8 kg/ha, base soil 95 kg/ha):

| Reading | Soil N (kg/ha) | `burnFactor` |
|---|---|---|
| Whole-field mean (legacy scalar view) | 375.2 | **1.0** (no burn) |
| Covered cell (per-cell view) | 655.4 | **0.7726** |
| Untouched cell | 95 | 1.0 |

The field-mean path sits below the 1.4× trigger (397.3 kg/ha) and returns no burn, while the covered cell burns at 0.77. That is the legacy whole-field mean-dilution bug the per-cell thresholds exist to avoid.

### Dispatcher-level (probe 4)

`probes/probe-04-live-burn.seed1.ts` drives the public tool surface on seed 1 (clock set to day 119 to sit in the corn planting window):

1. `order_input seed-corn` → `advance_one_day` → `configure_machine` (planter) → `plant_field` (corn, 40 ac). The planter completes Z-01 after one phase (`zoneProgress {Z-01: 100, Z-02: 20.3}`) and Z-02 after the second.
2. Seed 1 ships **no `fertilize`-capable implement**. `buy_machine {equipmentId: 'lime_capable_spreader', used: true}` purchases a used spreader; `configure_machine` attaches it to the row-crop tractor.
3. `order_input fertilizer-n` → `fertilise_field {fieldId: 'F-001', rate_lb_ac: 250, zoneId: 'Z-01'}`. 250 lb/ac is the per-pass maximum (`RATE_ABOVE_MAX` refused 1200 lb/ac).
4. After the order completes: `zoneSoils.Z-01.nitrogenKgHa = 282.7`, `Z-02 = 95`, whole-field `soil.nitrogenKgHa = 119.7`.
5. At the Night close:

| | Z-01 | Z-02 |
|---|---|---|
| cells | 81,000 | 80,800 |
| burned cells | **81,000** | **0** |
| floor cells | 0 | 0 |
| worst burn factor | 0.7058 | 1 |
| `qDay` | **0.9068** | 0.9693 |

- The burn is **not** mean-diluted: only cells in the treated zone burn, and the receipt is bounded counts per zone (`GridBurnReceipt`, `grid-tick.ts:237`).
- The scalar comparison at the same soil pools (`probe-04.scalarComparison`): the field mean with demand 112 kg/ha returns `burnFactor: 1`, while the Z-01 soil pool (282.7 kg/ha) returns `0.7188`. So an agent that read only `get_field_status.soil.nitrogenKgHa` would see no burn signal.

## Severity parity with the scalar path

Both paths call the same `burnFactorsForSoil` (`crop-nutrients.ts:284` and `kernels.ts:160`), so at identical soil the severity is identical. They differ only in *scope*: the scalar sees the field mean (diluted), the cell sees its own pool.

One qualification: the cell-level `nutrientCellTick` uses its own `sufficiency()` helper (`spatial/kernels.ts:151-156`) while the scalar wrapper uses `nitrogenStressFactor` for N. That is a sufficiency difference, not a burn difference; it does not change the burn curve.

## What a farmer can observe

Nothing directly (see `01-orientation.md`). The burn is recorded in `state.gridQuality.fields['F-001'].burn` and folded into `qDayByZone`; no tool returns either. The nearest agent-visible effect is a change in the settlement explain numbers from `harvestExplainView` (`observe-views.ts:4273`), which silently multiplies `cumulativeQuality` by `gridQualityFactorFor` (`:4306`).

## Verdict for this stage

**Correct and live.** The half-field over-rate burn fires at the right severity on the covered half only and the mean-diluted scalar reading does not mask it. The agent cannot see it without a tool fix (F5).
