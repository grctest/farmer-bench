# Stage 8 — Harvest timing: right, too early, too late

**Stage verdict:** Partially functional. Moisture, curing and delay are modelled, but the
catalog harvest months are not enforced (F-01), the 4-cut schedule is unreachable (F-02) and the
default zoned grade drops rain damage (F-03).

## Public tools and schema

| Tool | Action | Phase |
|---|---|---|
| `harvest_field` | `harvest` → `createHarvestWorkOrder` | `'*'` |
| `manage_forage` | `schedule` with `operation: mow_forage` / `rake_forage` / `bale_forage` | `M/A/E` |
| `get_field_status` | forecast + `harvestExplain` (`yieldLimiters`, `qualitySplit`) | `'*'` |
| `get_forecast` | field weather outlook p10/p50/p90 | `'*'` |

## Closed loop trace

| Element | Symbol | Evidence |
|---|---|---|
| Catalog cut months | `harvest.months = [5,6,8,9]` | source-verified |
| Harvest window gate | `harvestWindowBlock` returns `null` for `kind: 'months'` → **no gate (F-01)** | source-verified |
| Maturity gate | `stand.stage === 'mature'` required (95% of 1,000 °C-days) | source-verified |
| Per-cut concentration | `yieldPotentialPerAcre = annual / 4 = 1.5 t/ac` | source-verified |
| Hay moisture estimate | `estimateHayHarvestMoisturePct` (ideal 15, safe 18, typical 30, 4-day weather+RH) via `estimateHarvestMoisture` | source-verified |
| Loss from moisture/delay | `moistureCoupledHarvestLossPct` in `crop-completion-harvest.ts:884` (0.4/pt above safe, 0.3/day) | source-verified |
| Delay penalty on grade | `alfalfaForageQuality`: `(cuttingDelayDays - 3) * 0.008` | source-verified |
| Delay penalty on value | `forageMaturityFeedFactor`: `daysDelayed * 0.02`, × stand age | source-verified |
| Rain on curing hay | forage seam: `cureWindrowDay` +9% / −6 quality per rain day; whole-field `rainDamagePct`; zoned = 0 (F-03) | source-verified |
| Curing forecast | `projectForageWindrows` → `daysToBaleWindow`, `rainRiskDays`, `cureAdvice` | source-verified |
| Grain-only helpers | `drydownMoisture` / `moistureDiscountCents` are grain/elevator previews; hay settlement uses the moisture band, not these | source-verified |
| Early-cut premium | `foragePriceFactor` 1.08 and decaying 0.015/day to 0.75, −15% rain (when `use: 'forage'`) | source-verified |

## Observation

- `get_field_status` publishes the `harvestExplain` slice (settled harvest moisture, test
  weight and field-side harvest loss share) and the weather outlook.
- `manage_forage status` publishes each live windrow's moisture band, `daysToBaleWindow` and
  `rainRiskDays` before the agent bales.
- The agent is *not* told which catalog cut-month it is in, nor blocked outside one.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Harvest months [5,6,8,9] enforced | **fail (F-01)** | source-verified |
| 20–30% field moisture → 14–16% ideal | pass | source-verified |
| 15–18% safe band, 22% severe | pass (catalog; severe gate only on forage seam — F-04) | source-verified |
| `estimateHayHarvestMoisturePct` consumed at settlement | pass | source-verified |
| `moistureCoupledHarvestLossPct` consumed at settlement | pass | source-verified |
| `drydownMoisture` / `moistureDiscountCents` consumed for hay | no — grain/elevator-only helpers | source-verified |
| Late cutting degrades forage grade/value | pass | source-verified |
| Cure-window forecast before cutter | pass (forage seam + weather outlook) | source-verified |
| Rain downgrade in zoned harvest | **fail (F-03)** | source-verified |

## Timing reality

- **Too early:** impossible to cut (maturity gate requires 95% of 1,000 °C-days);
  `moistureCoupledHarvestLossPct` prices over-wet hay only when already harvested.
- **Too late:** `daysDelayed` discounts both grade and value; rained-on windrows lose moisture
  progress and quality.
- **Catalog timing:** a stand can mature and be cut in any month, and the per-cut target places
  cuts outside the published months (F-01/F-02).
