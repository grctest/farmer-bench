# Stage 2: Planting — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`plant_intercrop` (`M/A/E`) with `fieldId`/`field_id` and closed `companionId`/`companion_id` (`clover`, `vetch`, `cereal_rye`): one active companion per field, engine-priced seed cost, initial forage and rejection while a prior companion is active; direct mutation, not a field work order.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `plant_intercrop` in `intercroppingToolEntries` (`field_work`, `M/A/E`, order 151) | source-verified |
| Provider schema / fallback / aliases | Closed schema admits `fieldId`/`field_id`, `companionId`/`companion_id` | source-verified |
| Dispatcher validation | `isIntercropId` rejects unknown companion with `UNKNOWN_PRODUCT`; night mutation refusal | source-verified |
| Handler | `intercropping.ts#plant_intercrop` resolves field/profile, checks active companion, computes `acres * seedCostCentsPerAcre` and pays via ledger | source-verified |
| Engine mutation | Sets `field.intercrop = {companionId, plantedYearIndex, plantedDay, grazing: []}` and increments `field.forageKgHa` | source-verified |
| Scheduler / Night caller | None: direct mutation, no work order or capacity binding | source-verified |
| Persisted state / invariants | Companion record persists across ticks/year boundaries; `assertStateInvariants` checks cash/ledger | source-verified |
| Observation / alert | `get_intercrop_status` exposes the new companion; no alert names `plant_intercrop` (M-60-1) | source-verified |
| Ledger / NAV / scoring | Seed cost posts once to `seed`/`cash`; no growing-crop stand value for a companion-only field | source-verified |

## Positive path

A valid companion id on a free field charges engine-priced seed and creates standing forage that can be grazed or terminated.

## Negative / guard path

`PRECONDITION_FAILED` while a prior companion is active, `INSUFFICIENT_FUNDS` on a cash shortfall, `UNKNOWN_FIELD`/`UNKNOWN_PRODUCT` for bad ids; state is unchanged on rejection.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries#plant_intercrop
- src/farmbench/engine/intercropping.ts#plantIntercrop#INTERCROP_PROFILES#isIntercropId
- src/farmbench/engine/ledger.ts#postLedgerEntry

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding unique to this stage.
