# Findings and fixes — cherry orchard block

Severity: Critical (core-loop blocker, state corruption, harness crash, money
mint) · High (advertised capability dead, materially misleading, economically
exploitable or major compliance gap) · Medium (partial mechanic, hidden state,
material agent friction) · Low (localized schema/document/helper drift).

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PC-01 (CH-01) | High | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` refuses a cherry block until `clock.yearIndex − establishedYearIndex + 1 >= 5`. With `PERENNIAL_RUN_HORIZON_YEARS = 1` (365 days), age maxes at 1, so `get_perennial_profiles` reports `noMonetizationPath: true` / `inHorizonSaleOutlet: null` and no cherry lot or cash can ever be created in a scored run. Source-verified arithmetic, not a runtime claim. | Product decision (tracked, unresolved in `CHANGELOG.md`): either add a multi-year perennial attempt/horizon so bearing years are reachable and score them, or formally score cherry as a capital/NAV asset only and remove every in-horizon sale implication from tool descriptions and opportunity hints. Keep `NOT_BEARING` and `bearsWithinHorizon: false` honest in either case. | **Positive:** a multi-year attempt reaches year 5, `harvest_perennial_block` mints `FRUIT-<field>-<year>`, and `sell_perennial_fruit` posts cash. **Negative:** a year-1 cherry harvest returns `NOT_BEARING` with no lot, no cash and no ledger entry. |
| PC-02 (CH-06) | High | NAV and the capital exit use different bases. `src/farmbench/engine/scoring.ts#structureNavBasisCents` prices a structure at stamped `fullResaleValueCents`; nightly wear (`src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` → `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`) stamps that basis on every structure, including `PERENNIAL-<field>`. `src/farmbench/engine/perennial-blocks.ts#removeBlock` credits only `structure.resaleValueCents` (`salvageBasis: 'structure-resale'`), disclosing the gap as `removalHaircutCents`. NAV therefore overstates realizable cash by the accumulated wear haircut. | Use one authority for the block structure: in `scoring.ts#structureNavBasisCents`/`structureWriteDownCents`, price `PERENNIAL-*` structures at their current `resaleValueCents` (the same figure `removeBlock` credits), or make `removeBlock` credit the same `fullResaleValueCents` basis NAV uses. Preserve the existing same-year-harvest salvage charge so establish→harvest→remove cannot mint capital. | **Positive:** pre-removal NAV reconciles to post-removal cash plus the unchanged rest of the balance sheet. **Negative:** an establishment-year harvest followed by removal still credits zero salvage and mints no cash. |
| PC-03 | Medium | `src/farmbench/engine/perennial-blocks.ts#establishBlock` checks `cropStand`, fish pond, `enterpriseUse` and `energyUse` but not pending work orders. `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` only refuses an existing `cropStand`, so a `plant_field` order created before block establishment can later settle a `cropStand` onto a cherry block field, producing dual occupation that invariants do not reject. | In `establishBlock`, reject when any non-terminal work order's `effectData` names the field (`FIELD_OCCUPIED` with `enablingTool: 'cancel_work_order'`); in `applyPlantCompletion`, add `|| field.perennialBlock !== undefined` to the refusal predicate at `crop-completion.ts:798-804`. | **Positive:** establishing a cherry block while a plant order is pending is refused; cancelling the order then establishing succeeds. **Negative:** a queued plant order cannot create a crop stand on a block field, and `plant_field` on an established block still returns `BLOCK_FIELD_OCCUPIED`. |
| PC-04 | Low | `src/farmbench/tools/registry/perennial-blocks.ts`: `record_block_yield` declares `yieldScore` as a property but not a required alternative, and `sell_perennial_fruit` declares no `inputSchema`; `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` lists only `fieldId` for `record_block_yield` and nothing for `sell_perennial_fruit`. Missing arguments reach handlers and fail as `PRECONDITION_FAILED`/`NO_SUCH_LOT` instead of a boundary `VALIDATION_ERROR` with a named path. | Add `['yieldScore']` to `REQUIRED_TOOL_ARGS.record_block_yield` and `['lotId','lot_id']` to a new `REQUIRED_TOOL_ARGS.sell_perennial_fruit` entry in `tools/registry.ts`; give `sell_perennial_fruit` a closed `inputSchema` with `lotId`/`lot_id` properties in `tools/registry/perennial-blocks.ts`. | **Positive:** a call omitting `yieldScore` or `lotId` fails at dispatch with `VALIDATION_ERROR` and a named path. **Negative:** a valid `lot_id` snake alias still reaches `sellPerennialFruitLot` and settles at book value. |

## Resolved since prior audit

- **CH-F1/F2:** score validation/clamp and the corrected "no age adjustment"
  removal description with resale credit are present in current source
  (`perennial-blocks.ts#recordBlockYield`, `#removeBlock`;
  `tools/registry/perennial-blocks.ts#remove_perennial_block`;
  `state/invariants-extra.ts:539-543`).
- **CH-F3/F4:** live block age/load/next tool via `perennialBlockView` into
  `buildObservation`, and the `crop_id` alias admitted by the establish schema
  and required-argument alternatives.
- **Strawberry provisional tag (scope guardrail, not a cherry finding):** current
  source tags the strawberry lot as provisional and applies a source-tolerance
  haircut (`FAST_BEARING_PERENNIAL_PROVISIONAL`,
  `perennial-blocks.ts#harvestBlock`), so it is more than an advisory label;
  no cherry claim depends on it.

## Historical leads not re-reported as open

- The prior report's "PC-03 (Low): no fixed-seed orchard economics lane" is
  superseded by PC-01/PC-02 above (the impossibility is source-derived) and by
  the verification note that no runtime probe was authorized.
- No money mint, double posting, duplicate tool registration or harness crash
  was found in any reachable cherry path; none is claimed.
