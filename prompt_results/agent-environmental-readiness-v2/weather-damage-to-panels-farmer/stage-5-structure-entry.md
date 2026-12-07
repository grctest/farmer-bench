# Stage 5 — Structure entry

Does damaged structure reduce energy capacity (`convertFieldToEnergy` entry)?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Energy site structure (`src/farmbench/engine/diversified-enterprises.ts:675-685`) |
| Reachable | Yes | `convert_field_to_energy` |
| Executed | Yes | Structure created with condition 100 |
| Effective | Yes | `energyCapacityFactor(condition)` derates kWh (`diversified-enterprises.ts:808`, `813`) |
| Observable | Yes | `conditionFactor` in status (`diversification.ts:494`) and settlement data (`diversified-enterprises.ts:920`) |
| Settled | Yes | Revenue scales by condition |
| Repeatable | Yes | Deterministic |

## Per-stage trace

- Conversion adds a structure with `condition: 100` and resale basis
  (`diversified-enterprises.ts:675-685`).
- Storm damage writes that structure's condition
  (`events.ts:1046-1053` via `applyStructureConditionWrite`).
- Settlement reads `structureById.get(site.id)` and multiplies
  `resourceKwh * conditionFactor` (`diversified-enterprises.ts:807-813`).
- Disposal proceeds also scale by condition
  (`diversified-enterprises.ts:419-431`).

## What works

Panel condition is a real input to settled energy output; a damaged installation
earns less. This stage is fully functional.
