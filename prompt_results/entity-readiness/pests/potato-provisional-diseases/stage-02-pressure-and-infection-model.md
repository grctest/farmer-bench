# Stage 2: Pressure and infection model — potato_pvy / potato_blackleg (provisional)

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| Weather arithmetic is bounded and validated: degree-days clamp to [base,upper]; rain wetness min(24, precip*2.5), dew min(10, max(0,12-tMin)*(humidity/100)*1.5) | `src/farmbench/engine/pests.ts#pestDegreeDaysForDay (445), #leafWetnessHours (473)` | source-verified | — |
| Disease pressure = thermal*wetness*canopy*(0.6+0.4*inoculum), wetness=(hours-threshold*0.5)/threshold, default threshold 12 | `src/farmbench/engine/pests.ts#diseaseInfectionPressure (504-540)` | source-verified | — |
| `pestPressureComponents` is seeded from day+field+crop, not weather, and applies `advancePestPressure` with efficacy constants 0 | `src/farmbench/engine/agronomy.ts#pestPressureComponents:494-555, #advancePestPressure:513` | source-verified | PF7 |
| `cropWeatherStress` computes infectionPressure from degree-days/wetness but selects the disease profile excluding provisional | `src/farmbench/engine/crop-zones.ts#cropWeatherStress:1473-1510` | source-verified | PF2/PF8 |
| Telemetry patch persists infectionPressure/leafWetnessHours onto the stand | `src/farmbench/engine/agronomy.ts:1471-1473,1545 (#withStandTelemetry)` | source-verified | — |

## Complete trace

- **Public tool:** `scout_field` focus `pest`/`weed` -> `scoutingTruth` (scouting.ts:52-92).
- **Handler:** Night agronomy calls `cropWeatherStress` (agronomy.ts:1108) and patches stand telemetry (1471-1473,1545).
- **Engine mutation:** `diseaseInfectionPressure` bounded to [0,1]; `(1+0.5*infectionPressure)` modifies `diseaseFactor` at agronomy.ts:1179.
- **Persisted state:** `cropStand.infectionPressure`, `leafWetnessHours`.
- **Observation:** `scoutingTruth` prefers persisted infection pressure over the seeded disease component.
- **Ledger / NAV:** None at pressure-accumulation time.

## Findings raised in this stage

- PF2
- PF7
- PF8

## Regression proposals

- **Positive:** A wet, in-stage host stand accumulates bounded [0,1] infection pressure from `cropWeatherStress` and scouting reads it back.
- **Negative:** A stage outside `susceptibleStages` yields zero relevant pressure (`pestPressureComponents:539-549`) and no infection pressure persists for the audited profile.
