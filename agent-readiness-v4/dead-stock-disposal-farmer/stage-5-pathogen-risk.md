# Stage 5 — Pathogen risk (v4, seed 1)

**Works when compounding is enabled.** `src/farmbench/engine/livestock-husbandry.ts:1072-1076,1126-1145` still models `outbreakProbability` rising with days late toward `DISPOSAL_COMPOUND_OUTBREAK_CAP` and seeds a filth-route outbreak on the `disposal.avian` stream (`:1207`) with `DISPOSAL_COMPOUND_PATHOGEN='enteric'` (`:1076`). `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` remains the introduction path.

**Still-open (DS-01/DS-04).** On default standard the outbreak probability is never applied (compounding gate at `:1157-1162`), so pathogen risk from neglect is zero. Waste inspection — the intended detector — is still dead code: `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome:539`, `#sampleWasteDutiesForInspection:474`, `#wasteStandingHit:233`, `#wasteDutyCostCents:97`, `#pollutionLiabilityCents:485`, and `WASTE_DUTY_REGULATIONS:381` still have no live caller or tool.

**Agent impact.** Pathogen risk is fully modeled but unreachable in the default run, and there is no inspection signal. Source-verified, runtime not re-probed.
