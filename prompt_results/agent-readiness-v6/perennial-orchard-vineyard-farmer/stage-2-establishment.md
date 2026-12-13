# Stage 2 - Establishment

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tool: `establish_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:139-236`).
Engine: `src/farmbench/engine/perennial-blocks.ts#establishBlock` (399-510),
`#perennialBlockValueCents` (280-293).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry, domain `field_work`, phase `M/A/E`; hand-written closed schema with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system` anyOf alternatives | `tools/registry/perennial-blocks.ts:141-199` | source-verified |
| Reachable | Pass | unknown field `UNKNOWN_FIELD`; unknown crop or training system `UNKNOWN_PRODUCT` with valid lists | `perennial-blocks.ts:407-412`; tools `209-219` | source-verified |
| Reachable | Pass | one block per field (`PRECONDITION_FAILED`); no re-establishment in a year that already harvested or removed a block on that field | `perennial-blocks.ts:413-424` | source-verified |
| Reachable | Pass | field must be free of a fish pond, annual stand, enterprise use or energy use (`FIELD_OCCUPIED`) | `perennial-blocks.ts:425-435` | source-verified |
| Reachable | Partial | the guard does not check intercrop, pasture acres or protected structure, unlike `fishPondFieldBuildBlock` (PB-02) | `perennial-blocks.ts:425-435` vs `animal-enterprises.ts:317-363` | source-verified |
| Reachable | Pass | cash must cover `acres x establishmentCostPerAcre x training cost factor` (`INSUFFICIENT_FUNDS`) | `perennial-blocks.ts:436-439,280-293` | source-verified |
| Executed | Pass | posts `equipment` debit / `cash` credit for the priced capital and derives the cash balance from the ledger | `perennial-blocks.ts:468-480,496-499` | source-verified |
| Effective | Pass | block record carries crop, training, establishment date, target crop load and empty bounded yield history; successor disease pressure is stamped from field history for the orchard_replant host group | `perennial-blocks.ts:447-467`; `#orchardReplantSuccessorPressure` (825-852) | source-verified |
| Effective | Pass | `structures[]` asset id `PERENNIAL-<fieldId>`, capacity in acres, condition 100, resale = establishment cost; it is real NAV capital | `perennial-blocks.ts:274-277,481-488` | source-verified |
| Effective | Pass | duplicate structure is prevented by the one-block-per-field gate and the same deterministic id | `perennial-blocks.ts:413-415,481` | source-verified |
| Effective | Pass | annual `plant_field` refuses a block field with `PRECONDITION_FAILED BLOCK_FIELD_OCCUPIED` and `enablingTool: remove_perennial_block` | `tools/registry/field-work.ts:308-320` | source-verified |
| Observable | Pass | success data returns field id, cost, NAV asset id and successor pressure | `perennial-blocks.ts:501-508` | source-verified |
| Recoverable | Pass | all refusals return before mutation | `perennial-blocks.ts:406-439` | source-verified |

## Notes

- Establishment is available for all five profiles, but only strawberry can bear in the same year (F17-01).
- No establishment was executed.
