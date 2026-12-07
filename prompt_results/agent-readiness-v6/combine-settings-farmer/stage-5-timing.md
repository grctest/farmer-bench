# Stage 5 — Timing

Work-window suitability, trafficability, frost forecast, moisture-coupled loss,
and operator skill at completion.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `harvest_field` `trafficOverride`, `frostOverride`/`frost_override` `src/farmbench/tools/registry/field-work.ts:641-646` |
| Reachable | Pass | source-verified | overrides are explicit optional booleans; seed-derived forecast is authoritative |
| Executed | Pass | source-verified | `frostHarvestGate` `src/farmbench/engine/weather.ts`; `workWindowGateForOrder` `src/farmbench/engine/work-windows.ts:340` |
| Effective | Pass | source-verified | `moistureCoupledHarvestLossPct` `src/farmbench/engine/harvest-moisture.ts`; `workerSkillFactor` `src/farmbench/engine/workforce.ts:1127` |
| Observable | Pass | source-verified | `FROST_RISK` with quality risk and `workWindowAlerts` `src/farmbench/engine/work-windows.ts:374` |
| Settled/durable | Pass | source-verified | frost quality risk persisted on effect data
  (`WorkOrderEffectData`) and consumed at settlement |
| Repeatable | Pass | source-verified | queued order revalidates at activation (phase/weather gates) |

## Trace

- Tool/schema: overrides declared in the harvest schema.
- Handler: `createHarvestWorkOrder` computes forecast from `context.seed`
  (`registry-work-order-harvest.ts:517-544`); a caller `forecastMinC` never
  clears frost risk (seeded weather wins).
- Engine mutation: moisture/lodging/delay losses in
  `src/farmbench/engine/crop-completion-harvest.ts:819-828,1123-1141`.
- Scheduler/Night: work-window and weather Night passes.
- Persisted state: `frostRiskFlag` on field, `frostQualityRisk` on effect data.
- Observation: alerts + notices.
- Ledger/NAV: losses reduce lot quantity/value.
- Source symbols: `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`,
  `src/farmbench/engine/soil.ts#isTrafficable`,
  `src/farmbench/engine/workforce.ts#workerSkillFactor`.

Stage verdict: **fully functional** (source-verified; runtime not re-probed).
