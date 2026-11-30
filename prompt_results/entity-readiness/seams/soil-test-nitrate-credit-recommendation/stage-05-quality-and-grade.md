# Stage 5 — Quality and grade

Verifies sufficiency and harvest grade reflect the net credited N and a forged test cannot manufacture quality.

| Claim | Evidence | Class |
|---|---|---|
| Sufficiency reads credited soil pool | `engine/soil.ts#nutrientSufficiency` consumes soil N; `crop-nutrients.ts:187` combines Liebig sufficiency with burn factors | source-verified |
| Quality fold reaches yield | `engine/yield.ts#yieldPotential` consumes the nitrogen stress/sufficiency factor; `lat.md/crops.md#Yield and harvest` documents the live ET-deficit and nutrient path | source-verified, committed-artifact |
| Test cannot be caller-forged | `createSoilTestRecord:353` takes `soil`, `seed`, `clock`; no nitrate argument; `assertSoilTestRecord:633` validates composites, cost, dates and turnaround | source-verified |
| Invalid sampling fails closed | `assessSoilTestSamplingConditions:258` voids analytes; `soilTestNitrateCredit:476-483` returns `null` | source-verified |
| No double quality credit | one settlement stamp per test (`:527`); uptake draws only what soil holds (cap at pool) | source-verified |

**Trace:** credited soil N → `nutrientSufficiency` → `yieldPotential` → harvest quality/grade. A forged test value cannot enter because no nitrate field is accepted from the caller.
**Verdict:** PASS.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **quality and grade**, the current source is partially functional: `engine/soil.ts#createSoilTestRecord`, `engine/strip-trials.ts#stripTrialAlerts/#stripTrialYearReady`, `engine/crop-zones.ts#zoneStandPlanterParity`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
