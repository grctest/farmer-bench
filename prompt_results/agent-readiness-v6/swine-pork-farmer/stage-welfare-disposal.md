# Stage 5: Welfare, housing and disposal

Welfare bands, capacity, overstocking, mortality, disposal compounding and predation controls.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_welfare_report`, housing tools, `manage_predation action=register/install/dispose/hygiene/risk/status`. |
| Schema | action discriminator; control ids validated. |
| Registration/availability | `registry/predation.ts#predationToolEntries`; welfare read tool. |
| Handler | `welfareBand`, `checkHousingCapacity`, `overstockingConditionPenalty`, `disposalCompoundCharge`. |
| Engine mutation | condition/health penalties, dead-stock disposal cost, control installations. |
| Scheduler/Night caller | livestock tick applies crowding/heat/mortality. |
| Persisted state/invariants | herd condition; predation records; `assertLivestock`. |
| Observation/alert | welfare and predation notices. |
| Ledger/NAV | disposal and hygiene charges. |
| Source symbol | `src/farmbench/engine/livestock-welfare.ts#welfareBand`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: predation actions are exactly those listed in the registry description.
2. Registration: single entry.
3. Availability: livestock domain.
4. Handler: install validates control id and permit.
5. Engine mutation: persisted controls and costs.
6. Night: mortality/crowding effects.
7. Invariants: validated.
8. Observation: status and risk readouts.
9. Ledger: charges posted.
10. Evidence: source-verified.

A welfare label does not create a premium by itself; it feeds procedure multipliers (`livestock-welfare.ts`).

## Verdict

Fully functional in source. Runtime not re-probed.
