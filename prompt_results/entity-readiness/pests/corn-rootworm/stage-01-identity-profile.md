# Stage 1: Identity and profile — `corn_rootworm`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| profile loads with band | `pests.ts#PEST_PROFILES:99-112` | source-verified | PASS |
| host ids in `cropIds` | `pests.ts:103` | source-verified | PASS — corn, corn_early |
| stage gate in `susceptibleStages` | `pests.ts:111` | source-verified | PASS — emergence, vegetative |
| scouting exposes state-derived numbers | `field-work.ts#scout_field`; `field-work-advisory.ts#pestProfileForCrop` | source-verified | PASS |

**Trace:** `scout_field`, `spray_field`, `release_beneficials` and `pestEpidemiologyAdvice` registered once in the field-work surface; `TOOL_REGISTRY` asserts uniqueness and exports closed schemas; provider/availability gates expose them; handlers persist observations; live pressure via `advancePestPressure` (`agronomy.ts:512`) and `diseaseInfectionPressure` (`crop-zones.ts:1505`); harvest persists in `crop-completion-harvest.ts`. `pestObservationAlerts` (`pests.ts:352-404`) reaches observation via `observe-views.ts:2693`. **source-verified**; design intent in `lat.md/precision-agronomy.md` is **committed-artifact** only. No runtime probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity profile**, the current source is fully functional at the source-wiring level: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The entity-level caveat (V-03/F03 (Degree-day band is advisory-only in the live settlement path)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
