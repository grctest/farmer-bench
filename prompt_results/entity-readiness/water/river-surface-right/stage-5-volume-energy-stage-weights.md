# Stage 5 — Volume, energy and stage weights

Verdict: **Fully functional**. **source-verified**.

## Persona

Seed `7`, ruleset `standard`, pivot farm, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `LITRES_PER_ACRE_MM = 4,046.8564224` | `water-rights.ts:88` | source-verified | pass |
| `irrigationVolumeLitres` converts depth and rejects negative | `:862-869` | source-verified | pass |
| `wellCapacityMm = cap×1440×condition/100×availability/(acres×L/acre-mm)` | `:366-384` | source-verified | pass |
| `irrigationEnergyKwh` divides by efficiency clamped 0.05..1 | `:873-889` | source-verified | pass |
| surface 11¢ / reclaimed 10¢ / else 12¢ per kWh | `:1920-1932`; `water.ts:452-460` | source-verified | pass |
| stage weights (corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; planted/emergence 0.7) | `:911-941` | source-verified | pass |
| persisted field water and energy cash actually change | `:1888-1993`, `:2072-2089` | source-verified | pass |

## Complete trace

- **Exposed.** No dedicated tool for the math; `irrigate_field`/`schedule_irrigation` accept depth and expose `get_water_status.projectedEnergyCostCents` as an advisory estimate (`water.ts:261-273`, labelled `projectedEnergyAdvisory: true`).
- **Reachable.** Settlement runs when an irrigate work order completes via the scheduler; `applyIrrigateCompletion` (`water-rights.ts:1726-2090`) is called from crop-completion with `effectData.kind === 'irrigate_field'`.
- **Executed.** Volume `irrigationVolumeLitres(appliedMm, order.acres)` → `volumeMl` (`:1911-1912`); energy `irrigationEnergyKwh` (`:1913-1917`); cost `irrigationEnergyCostCents` with `electricityCentsPerKwh = right.energyCostCentsPerKwh ?? (surface 11 / reclaimed 10 / 12)` (`:1920-1932`). The surface right purchased through the tool carries the catalog `11` from `water.ts:454`, so the fallback literal is only for legacy rights.
- **Effective.** Permit `usedMl` increases by `volumeMl` and an `IrrigationEventState` records `volumeMl/energyKwh/costCents` (`:1933-1956`). Soil water gains `effectiveMm = appliedMm × stageWeight × uniformityFactor × setback.efficacyFactor × variableIrrigationFactor` (`:1857-1904`), capped at field capacity; excess is `wastedWaterMm` (`:1905-1910`). Cash decrements by `costCents` and a `utilities debit / cash credit` ledger pair posts once (`:2072-2089`).
- **Observable and recoverable.** Notices disclose capacity clamping (`IRRIGATION_CAPACITY_CLAMPED`, `:1820-1841`), over-application (`:2013-2029`) and ignored caller inputs (`:2030-2051`); `irrigationWindowAdvice` publishes weight/in-peak/peak stages (`water-rights.ts:957-979`) via `get_field_status` and `get_water_status`.
- **Settled and durable.** Water state and field soil are persisted; `assertWater` validates event cost is a safe non-negative integer (`invariants-sensing-marketing-water.ts:414-427`); `assertSummaryInvariants` runs each tick (`tick.ts:109`).
- **Repeatable and economical.** Per-pass costs are bounded and integer; reapplying the same work order is suppressed by dispatcher idempotency (`dispatcher.ts:921-962`) and per-event ids `IRR-<order.id>`.

## Exact source symbols

`engine/water-rights.ts#irrigationVolumeLitres/#wellCapacityMm/#irrigationEnergyKwh/#irrigationEnergyCostCents/#IRRIGATION_STAGE_WEIGHTS/#irrigationStageWeight/#irrigationWindowAdvice/#applyIrrigateCompletion` · `tools/registry/water.ts#waterToolEntries (projected energy)`.

## Gaps

None specific. Note the economic caveat RS-04: energy is small relative to the purchase price.
