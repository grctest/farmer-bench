# Stage 2 — One-shot credit

Verifies settlement applies the credit once and survives tick/year boundary.

| Claim | Evidence | Class |
|---|---|---|
| Settlement applies credit to soil pool | `engine/soil-test.ts#settleSoilTestNitrateCredits:538-550` calls `applyNutrientFlux` with `nitrogenKgHa: credit.creditedKgHa` | source-verified |
| Once-only stamp | `:527` skips tests with existing `nitrateCreditSettlement`; `:546` writes `{ creditedKgHa, settledAt }` | source-verified |
| Fail-closed on stale/invalid | `:528` requires `soilTestResultAvailable`; `:537` skips null/non-positive credit | source-verified |
| Durable across year boundary | stamp is a persisted `SoilTestDate` (`{ yearIndex, day }`); validated in `#assertSoilTestRecord:640-651` | source-verified |
| Live Night caller | `engine/strip-trials.ts#settleStripTrialsNight:307` → `engine/finance-system.ts:149` | source-verified |
| Second credit writer | `tools/registry/field-work.ts:912-955` applies `creditedKgHa` directly at sample time when results are available and not a replay — STN-02 | source-verified |
| Coupling to strip trials | settlement is reached only through `settleStripTrialsNight`, a differently-named pass — STN-03 | source-verified |

**Trace:** Night → `finance-system.ts:149` → `settleStripTrialsNight` → `settleSoilTestNitrateCredits` → `field.soil` + `test.nitrateCreditSettlement`.
**Verdict:** PARTIAL — one-shot stamp works; two structural concerns remain.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **one shot credit**, the current source is partially functional: `engine/soil.ts#createSoilTestRecord`, `engine/strip-trials.ts#stripTrialAlerts/#stripTrialYearReady`, `engine/crop-zones.ts#zoneStandPlanterParity`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
