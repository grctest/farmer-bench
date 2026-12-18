# Stage 5 — Volume, energy and stage weights

Verdict: **Fully functional** [source-verified]. Volume, energy and stage/pivot weights change persisted field water and posted cents, not just notices.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `irrigate_field` depth `mm`/`depthMm`/`depth_mm`; `get_water_status` `plannedMm`/`plannedAcres` energy preview; `inspect_pivot` uniformity. |
| Reachable | Pass | Order-time gates (stage 3); negative depth rejected as `RangeError` / validation. |
| Executed | Pass | `applyIrrigateCompletion` computes volume, energy, stage weight, uniformity, setback efficacy and writes soil water + ledger. |
| Effective | Pass | `targetWater` clamps soil to field capacity; `costCents` debits `utilities` and credits `cash`; stage weight multiplies effective mm. |
| Observable/recoverable | Pass | `IRRIGATION_CAPACITY_CLAMPED`, `IRRIGATION_OVERAPPLICATION`, `PIVOT_UNIFORMITY`, `WATER_CALLER_INPUT_IGNORED` notices; `projectedEnergyCostCents` advisory. |
| Settled/durable | Pass | One ledger posting per completion; `irrigationEvents` bounded to 400; cash via `accountBalanceCents`. |
| Repeatable/economical | Pass (static) | `usedMl` accumulates once per volume; `pumpedTodayLitres` prevents same-day double delivery. |

## Complete trace

- **Public tools/actions & schema**: `irrigate_field` required `[fieldId|field_id]`, `[mm|depthMm|depth_mm]`; optional `growthStage`, `uniformityPct` (caller fill only); `get_water_status` `plannedMm`, `plannedAcres`; `inspect_pivot` `uniformityPct`/`uniformity_pct`, `service`.
- **Registration/availability**: `field-work.ts:467-489`, `water.ts:117-314`.
- **Handler**: `applyIrrigateCompletion` (`water-rights.ts:1726-2090`). Key sequence: burst gate → right/well resolution → `appliedMm = min(mm, remainingRightMm, remainingCapacityMm)` → stage authority (`resolveIrrigationAuthority`) → `irrigationStageWeight` → `pivotUniformityFactor`/`walkPivotInspection` → `fieldWaterSetbackCheck` → `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor` → VRI settlement → `targetWater` → energy cost → ledger.
- **Engine mutation**: `fields[fieldIndex].soil.waterMm = targetWater`; `water.rights[].usedMl += volumeMl`; `water.irrigationEvents += { volumeMl, energyKwh, costCents, wastedWaterMm? }`; `finance.cashCents -= costCents`; ledger `utilities` debit / `cash` credit.
- **Scheduler/Night caller**: work-order completion via `crop-completion.ts:1769-1771`.
- **Persisted state/invariants**: `state.water.irrigationEvents` bounded (`MAX_IRRIGATION_EVENTS = 400`), `usedMl <= annualLimitMl` checked at every boundary.
- **Observation/alert**: notices above; `get_water_status` publishes per-field `wellCapacityMmAtAcres`, `pumpedTodayMm`, `windowAdvice`, `projectedEnergyCostCents` labelled `projectedEnergyAdvisory`.
- **Ledger/NAV settlement**: `postLedgerEntry(state.ledger, clock, 'Irrigate <id>', [utilities debit, cash credit])` (`:2073-2081`).
- **Exact symbols**: `water-rights.ts#irrigationVolumeLitres` (`LITRES_PER_ACRE_MM = 4,046.8564224`, `:88`), `#irrigationEnergyKwh` (`:873`), `#irrigationEnergyCostCents` (`:892`), `#IRRIGATION_STAGE_WEIGHTS` (`:911`, corn flowering 1.5 / grain fill 1.25; soybean grain fill 1.4; planted/emergence 0.7; mature/failed 0.5), `#irrigationStageWeight` (`:931`), `#irrigationWindowAdvice` (`:957`), `#pivotUniformityFactor` (`:987`, ≥85% → 1, else `max(0.5, 0.55+pct/200)`), `#walkPivotInspection` (`:1008`).
- **Evidence class**: source-verified.

## Notes

- Tariff resolution at settlement (`:1920-1926`): `right.energyCostCentsPerKwh ?? (surface ? 11 : reclaimed ? 10 : 12)`, so the 11/10/12¢-per-kWh schedule is live; the catalog supplies the tariff on purchase.
- Energy divides megalitres by pump efficiency clamped to [0.05, 1] at 1.8 kWh/ML (`:879-889`).
- `variableIrrigationFactor(field)` (`variable-irrigation.ts:79`) multiplies effective mm when no zoned settlement; zoned settlement uses the acre-weighted effective mm (`:1890-1904`).
