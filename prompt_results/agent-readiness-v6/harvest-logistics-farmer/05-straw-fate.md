# Stage 5 — Straw fate

**Gate verdict: partial (High).** `manage_harvest action=straw` is reachable and persists `field.strawFate`, but no residue, nutrient, erosion, bale or grazing settlement reads it. It is an advisory record, not residue accounting.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public tool/schema | `manage_harvest action=straw` (`tools/registry/harvest-logistics.ts:91-109`); `fate` is in the committed provider schema (`docs/reference/tools/field-work-31.json:569`) | source-verified / committed-artifact |
| Handler | `setStrawFate` (`engine/harvest-logistics.ts:207-224`): validates the field, writes `strawFate` |
| Allowed values | `bale`/`chop`/`graze` enforced by the tool (`harvest-logistics.ts:94-100`) | source-verified |
| Persisted state | `FieldState.strawFate` (`engine/state/field-state.ts:55`) | source-verified |
| Invariants | No straw-specific invariant beyond base field validation | source-verified |
| Consumers | Only observation and status: `observe-views.ts:2027` and `harvest-logistics.ts:117-122`. Grep across `src/` finds no other reader | source-verified |
| Downstream truth | `residueKgHaForHarvest` (`engine/crop-completion.ts:513`) and `applyFieldOperationCompletion` (`engine/crop-operations.ts:1505`) do not read `strawFate`; no bale/grazing work-order caller reads it | source-verified |
| Ledger/NAV | No posting (`costCents: 0`, `harvest-logistics.ts:222`) | source-verified |
| Gate verdict | Partial — V33-03 | source-verified |

## Findings in this stage

- **V33-03 (High, re-framed)**: straw fate is persisted and observable but unconsumed. The historical "unreachable" claim is **not reproduced**: `fate` is in the committed provider schema. The advertised residue/nutrient accounting does not exist, so choosing bale vs chop vs graze changes no residue, nutrient, erosion or cash outcome.
