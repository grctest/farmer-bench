# Stage 2 — Establishment

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized.

## Stage verdict

**Partially functional.** `establish_perennial_block` is registered once, reachable, and
executes a real priced mutation: it validates the field, the closed crop set and the
training system, refuses an occupied field, posts a balanced ledger entry, creates the
block record and its NAV structure, and annual `plant_field` is then refused on the field.
The constraints are capital reachability (the cheapest block on the only opening field
costs more than opening cash plus the operating line) and one-directional occupancy
(other land-use tools do not check for a block). No runtime proof of the dispatcher path
exists in this audit.

## Evidence matrix

| Gate | Authority (exact symbol) | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `registry/perennial-blocks.ts#perennialBlockToolEntries` (lines 139-238) | One `establish_perennial_block` entry, order 146.6, domain `field_work`, phase `M/A/E`, hand-written closed schema with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run` and `allOf` named alternatives | source-verified |
| Reachable | `registry.ts#availableToolsForState`; `engine/perennial-blocks.ts#establishBlock` | No `available` predicate; refuses only an unknown field, occupied field, missing cash, or unknown crop/training id | source-verified |
| Executed | tool `invoke` → `establishBlock` → `postLedgerEntry` | Handler calls the engine once; the dispatcher commits only after `assertStateInvariants` and `assertNoCatalogReferences` | source-verified |
| Effective | `establishBlock` (lines 398-509) | Persists `perennialBlock`, appends the `PERENNIAL-<fieldId>` structure, posts capital, updates `finance.cashCents` from the ledger | source-verified |
| Observable / recoverable | tool result; `plant_field` guard | Result carries `fieldId`, `costCents`, `navAssetId`, optional `successorDiseasePressure`; refusals are specific codes | source-verified |
| Settled / durable | `ledger.ts#postLedgerEntry`; `scoring.ts#collectRawSums` | Balanced posting; structure enters the `structures` NAV bucket; survives snapshot/round-trip through `FieldState` | source-verified |
| Repeatable / economical | `establishBlock`; `removeBlock` | One block per field; a removal blocks re-establishment in the same year; the named crops cannot repay inside 365 days | source-verified |

## Trace

1. **Public tool and exact schema.** `establish_perennial_block` (registry file lines
   139-238): `additionalProperties: false`; properties `fieldId`, `field_id`, `cropId`,
   `crop`, `crop_id`, `trainingSystem`, `training_system`, `dry_run`; three `allOf` `anyOf`
   clauses each requiring one spelling of field, crop and training system.
   `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` repeats the same named alternatives
   (lines 588-592), and `withDeclaredRequiredArgs` adds them to the hand-written schema.
2. **Registration and availability.** Spread into `TOOL_REGISTRY` from
   `perennialBlockToolEntries` (`registry.ts` line 159); unique name enforced by
   `TOOL_BY_NAME` construction (throws on duplicate). No state predicate, no prerequisite
   domain, no placeholder. Phase `M/A/E` only.
3. **Handler.** `invoke` reads the aliases with `stringArgAny`, validates
   `isPerennialCropId` and `isTrainingSystem` (else `UNKNOWN_PRODUCT` with
   `validKinds`/`trainingSystems`), runs `perennialCapacityGate(state, 'establish')`
   (12 h owner cap from `OWNER_OPERATOR_BANDS.maxHoursPerDay`), calls the engine, and on
   success adds `PERENNIAL_OWNER_HOURS.establish = 4` to
   `extendedSystems.wellbeing.workedHoursToday`.
4. **Engine mutation.** `establishBlock` (`engine/perennial-blocks.ts` lines 398-509):
   - refuses `UNKNOWN_FIELD`, `PRECONDITION_FAILED` (existing block, or a harvest/removal
     already stamped this crop year), `FIELD_OCCUPIED` (fish pond, annual `cropStand`,
     `enterpriseUse`, `energyUse`), `INSUFFICIENT_FUNDS`, `UNKNOWN_PRODUCT`;
   - computes `costCents = field.acres × establishmentCostCentsPerAcre × trainingCostFactor`
     via `perennialBlockValueCents` (lines 279-292);
   - stages a successor disease stamp from `orchardReplantSuccessorPressure` when the field
     history carries orchard-replant pressure;
   - posts `equipment` debit / `cash` credit through `postLedgerEntry` and rewrites
     `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`;
   - appends a structure `{ id: 'PERENNIAL-<fieldId>', capacity: acres, condition: 100,
     resaleValueCents: perennialBlockValueCents(...) }`.
5. **Scheduler / Night caller.** No work order. Night writers that later touch the block:
   `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (every 30th
   day, −0.5 condition via `machinery.ts#applyStructureConditionWrite`) and the agronomy
   winter-injury stamp (stage 3).
6. **Persisted state and invariants.**
   `FieldState.perennialBlock` carries `cropId`, `trainingSystem`, `establishedYearIndex`,
   `establishedDay`, optional prune/thin stamps, `cropLoadPct`, `yieldHistory`; the module
   augmentation adds frost/disease/season fields. `assertExpansionState` bounds the block:
   published crop id, training system, day 1..365, crop load 0..100, at most four history
   entries with scores 0..1. `assertStateInvariants` also validates the structures array and
   the field-history series (relevant to stage 6).
7. **Observation / alert.** Field observation exposes the block view (stage 1);
   `perennialBlockAlerts` immediately raises prune/thin alerts (the new block has no
   current-season prune) and `perennialPaybackAlerts` raises the horizon warning for the
   named crops.
8. **Ledger / NAV settlement.** Establishment is holding-NAV neutral: cash −cost, and the
   structure adds the same amount to the `structures` bucket (`scoring.ts` lines 790-796,
   haircut 0.5 only on the forced basis, lines 1054-1080). The structure resale is what
   `removeBlock` later returns.

## Establishment findings and arithmetic

- **Reachability (capital).** The canonical opening has one field, `F-001`, 40 acres
  (`src/farmbench/engine/scenario.ts` lines 707-750), opening cash 10,000,000c and an
  operating line of 5,000,000c (`scenario.ts` lines 82-83, 772-774). Cheapest possible
  block on that field is strawberry `open_center`:
  40 × 600,000 = **24,000,000c**, which is 9,000,000c above cash + line. Apple is
  72,000,000c, grape 88,000,000c, peach 60,000,000c, cherry 80,000,000c. A correct agent
  must first obtain credit, liquidate opening assets, or acquire a smaller field; the block
  tool itself offers no acreage scoping and gives `INSUFFICIENT_FUNDS` with no
  `enablingTool`.
- **PO-02 (Medium, occupancy).** Occupancy is enforced only from the block side.
  `establishBlock` checks pond, `cropStand`, `enterpriseUse`, `energyUse` and an existing
  block, but:
  - `src/farmbench/engine/transplants.ts#useTransplantBatch` checks only `cropStand` and
    `energyUse` (line 470), and `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
    (the single planting choke used by `plant_transplants`) checks pond, pasture and
    `cropStand` but never `perennialBlock`, and `crop-completion.ts#applyPlantCompletion`
    refuses only an existing `cropStand` (line 800). A transplant planting can therefore
    complete on a block field.
  - `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` checks
    `cropStand`/`energyUse` but not `perennialBlock` (lines 695-704), and
    `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` checks pond,
    energy and existing protection but not the block (lines 221-229).
  - `establishBlock` does not look at `field.zones[].cropStand` or `pastureAcres`, so a
    zoned cropped field or a pasture-assigned field can also carry a block.
  The resulting state passes the invariant hub: `assertExpansionState` validates block
  internals only and no cross-enterprise exclusivity rule exists.
- **PO-08 (Low, ledger classification).** Establishment debits the `equipment` account
  (line 473) while the asset is a member of `state.structures`, is scored in the
  `structures` bucket and is sold/divested as a structure; `sell_structure` posts to the
  `structures` account (`tools/registry/structures.ts` lines 264-300). Wear reduces the
  structure's resale value without a ledger loss entry, so `removeBlock` can leave a
  residual balance in `equipment` that no asset backs.
