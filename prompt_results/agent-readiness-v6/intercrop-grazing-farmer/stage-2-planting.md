# Stage 2: Planting — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`plant_intercrop` (`M/A/E`) with `fieldId`/`field_id` and `companionId`/`companion_id`: one active companion per field, engine-priced seed, initial forage and rejection of an existing active companion.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry / phase | Single `plant_intercrop` entry, order 151, domain `field_work`, phase `M/A/E` | source-verified |
| Schema / aliases | `stringArgAny(input,'fieldId','field_id')`, `stringArgAny(input,'companionId','companion_id')` | source-verified |
| Closed id set | `isIntercropId` over `INTERCROP_PROFILES`; current profiles are clover, vetch, cereal_rye, oats_nurse, cover_mix | source-verified |
| Dispatcher validation | Unknown id → `UNKNOWN_PRODUCT` before engine call; night mutation lock via `invokeToolCore` | source-verified |
| Engine mutation | `plantIntercrop` posts seed debit/cash credit via `pay`, sets `field.intercrop` and adds `profile.forageKgHa` | source-verified |
| Re-pricing | `costCents = max(1, round(field.acres * profile.seedCostCentsPerAcre))`; no caller cost argument | source-verified |
| Guard paths | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED` for active companion, `INSUFFICIENT_FUNDS` | source-verified |
| Persisted state / invariant | `field.intercrop` is a bounded state seam checked by the invariant hub | source-verified |
| Ledger / NAV | One ledger entry per plant; cash recomputed from `accountBalanceCents` | source-verified |
| Observation | New companion visible through `get_intercrop_status` and field status | source-verified |

## Positive path

An affordable, valid id on a bare or terminated field posts one seed debit and creates standing forage with no work order.

## Negative / guard path

An active, unterminated companion returns `PRECONDITION_FAILED` with state unchanged; an unknown id returns `UNKNOWN_PRODUCT`. The companion set is a **superset** of the prompt's three ids (adds `oats_nurse`, `cover_mix`), which does not block the persona.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries (order 151)
- src/farmbench/engine/intercropping.ts#plantIntercrop#INTERCROP_PROFILES#isIntercropId#pay
- src/farmbench/engine/ledger.ts#postLedgerEntry#accountBalanceCents
- src/farmbench/engine/state/field-state.ts#IntercropState

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None at this stage; the registration and mutation are live.
