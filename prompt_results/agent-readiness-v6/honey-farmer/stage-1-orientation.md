# Stage 1 - Orientation

Goal: colony strength, mite/withdrawal state, split readiness, winter risk, bloom calendar, buyer standing and enabling tools.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_apiary_quality`, `get_bee_treatment_guard` (order 41), `manage_bees action=inspect`, `get_observation`, `get_profit_levers` | committed-artifact |
| Reachable | pass | reads are phase `'*'` or apiary-domain reads | committed-artifact |
| Executed | pass | `apiaryObservationProjection` derives siting, forage, bloom, mite and winter-risk evidence for observation and `get_apiary_quality` | committed-artifact |
| Effective | pass | responds from persisted colony state; the mite damage gate is one shared constant (`MITE_HEALTH_DEBIT_THRESHOLD` 0.5) | committed-artifact |
| Observable / recoverable | pass | mite, starvation, split and winter alerts with enabling tools | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees inspect`, `get_observation`, `get_profit_levers`.
- Owner symbols: `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`, `#assessHiveSiting`, `#geographyForageFactor`, `#bloomBonusForField`; `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`.
- Mutation: none.

## Findings

- **HNY-07 (Low)** `deriveSplitReady` (`src/farmbench/engine/bees.ts:346`) has no production caller, so split readiness shown to the agent must come from a different path. See `findings-and-fixes.md`.
