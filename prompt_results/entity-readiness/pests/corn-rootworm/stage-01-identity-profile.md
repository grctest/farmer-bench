# Stage 1: Identity and profile — `corn_rootworm`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| profile loads with band | `pests.ts#PEST_PROFILES:99-112` | source-verified | PASS |
| host ids in `cropIds` | `pests.ts:103` | source-verified | PASS — corn, corn_early |
| stage gate in `susceptibleStages` | `pests.ts:111` | source-verified | PASS — emergence, vegetative |
| scouting exposes state-derived numbers | `field-work.ts#scout_field`; `field-work-advisory.ts#pestProfileForCrop` | source-verified | PASS |

**Trace:** `scout_field`, `spray_field`, `release_beneficials` and `pestEpidemiologyAdvice` registered once in the field-work surface; `TOOL_REGISTRY` asserts uniqueness and exports closed schemas; provider/availability gates expose them; handlers persist observations; live pressure via `advancePestPressure` (`agronomy.ts:512`) and `diseaseInfectionPressure` (`crop-zones.ts:1505`); harvest persists in `crop-completion-harvest.ts`. `pestObservationAlerts` (`pests.ts:352-404`) reaches observation via `observe-views.ts:2693`. **source-verified**; design intent in `lat.md/precision-agronomy.md` is **committed-artifact** only. No runtime probe.
