# Stage 4 — Weather and foraging conditions (honey bees, rerun3)

Verified current: `forageWeatherFactor`, `apiaryBloomActive` and near-bloom 1.15 gate nectar intake in the daily tick and `updateColony`; forecast disclosed in observation. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Forage weather factor | `bees.ts#forageWeatherFactor` | source-verified | pass |
| Bloom gate | `bees.ts#apiaryBloomActive` | source-verified | pass |
| Nectar 0.08 kg/day gated | `bees.ts#updateColony` | source-verified | pass |
| Observation / winter risk | `observe.ts#buildObservation`, `deriveWinterRisk` | source-verified | pass |

## Full trace

- **Tool/action:** forecast/status observation; feeding as enabling tool.
- **Handler/Night:** weather × bloom × colony health determine nectar; stored in honey/syrup and `deriveWinterRisk`.
- **Observation:** forecast and forage conditions published before action.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 4 — Weather and foraging conditions (honey bees, rerun3)** is **fully functional** against current source. Live symbols for this path include `bees.ts`, `apiary-quality.ts#driftExposureForPlacement/#extractionLabour/#honeyGrade`, `apiary-gates.ts#splitGate`, `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `manage_bees`, `assertApiaryContracts`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
