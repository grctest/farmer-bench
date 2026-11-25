# Stage 5 — Welfare, housing, and disposal

Stage verdict: Fully supported by source — welfare banding, crowding, heat/stocking pressure, mortality, disposal compounding, and recovery tools reach observations and settlement.

## Scope

`get_welfare_report`, housing/pasture tools, `manage_predation` where applicable; confinement/range effects, heat/stocking, mortality, disposal compounding, and recovery.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`get_welfare_report`), `src/farmbench/tools/registry/housing.ts#housingToolEntries`, `src/farmbench/tools/registry/predation.ts#predationToolEntries` | source-verified |
| Provider schema / fallback / aliases | fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |
| Handler | welfare/housing status handlers read live herd/structure state | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-welfare.ts#welfareBand`; `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `#arrivalStandstill` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` includes disposal/housing/predation Night passes | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `get_welfare_report`, welfare alerts in observation | source-verified |
| Ledger / NAV / scoring | welfare/condition affects herd value; disposal fines post cash | source-verified |

## Positive path

Confinement/range conditions produce a state-derived welfare band; crowding raises condition penalties and mortality; timely disposal avoids compounding charges.

## Negative / guard path

Overstocking is rejected at move-in; late disposal compounds a fine; a welfare label alone does not create a premium (no advertising claim is paid without a sale gate).

## Source citations

- `src/farmbench/engine/livestock-welfare.ts#welfareBand`
- `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`
- `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `#arrivalStandstill`

## Findings

No stage-specific finding.
