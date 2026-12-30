# Stage 02 — Establishment and block creation

**Stage verdict:** partial (source-verified). The engine path is complete and
single-posting, but the block is unreachable on the shipped opening (CH-02) and
the emptiness guard omits an active intercrop (CH-07).

## Trace

`establish_perennial_block` (`perennialBlockToolEntries`, order 146.6, domain
`field_work`, phase `M/A/E`) → handler validates
`isPerennialCropId(cropId)` / `isTrainingSystem(trainingSystem)` →
`perennialCapacityGate(state, 'establish')` (4 owner hours) →
`establishBlock(state, fieldId, cropId, trainingSystem, clock)` →
`perennialBlockValueCents` → ledger post.

`establishBlock` (`src/farmbench/engine/perennial-blocks.ts`) checks, in order:

1. `UNKNOWN_FIELD` — field missing.
2. `UNKNOWN_PRODUCT` — profile/training missing.
3. `PRECONDITION_FAILED` — field already carries `perennialBlock`.
4. `PRECONDITION_FAILED` — `field.lastPerennialHarvestYearIndex ===
   clock.yearIndex` or `field.lastPerennialRemovalYearIndex === clock.yearIndex`.
5. `FIELD_OCCUPIED` — `fishPondForField`, `field.cropStand`,
   `field.enterpriseUse` or `field.energyUse` present.
6. `INSUFFICIENT_FUNDS` — `cashCents < costCents`.
7. On success it writes a `perennialBlock` with `cropId`, `trainingSystem`,
   `establishedYearIndex`, `establishedDay`, `cropLoadPct =
   profile.targetCropLoadPct` (68), `yieldHistory: []` (and an optional
   successor disease stamp).
8. It posts one ledger entry: `equipment` debit / `cash` credit
   `perennialBlockValueCents(field, cropId, trainingSystem)`.
9. It appends a structure `{ id: 'PERENNIAL-<fieldId>', name, capacity:
   round(acres), capacityUnit: 'ac', condition: 100, resaleValueCents:
   perennialBlockValueCents(...) }`.

**Cost/NAV arithmetic** (`perennialBlockValueCents`):
`max(1, round(acres × 2,000,000 × trainingSystemCostFactor))`.
For the 40-acre opening field: 80,000,000¢ (`open_center`), 84,000,000¢
(`vertical_shoot`), 94,400,000¢ (`pergola`), 73,600,000¢ (`spur_pruned`).

**Rollback:** every rejection returns before any ledger or state write, and the
function is pure (`{ ok: false, code }` carries no state), so no partial block,
structure or posting can exist. The tool also returns the original `state` on a
failed engine result.

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Public tool / schema | `establish_perennial_block` | order 146.6, `field_work`, `M/A/E`; properties `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run`; three `allOf` required groups | source-verified |
| Reachability | `availableToolsForState` | no `available`/prerequisite; visible in any standard farm in M/A/E | source-verified |
| Handler | `perennialBlockToolEntries` | validates crop/training; 4 owner hours; forwards `state.clock` | source-verified |
| Engine | `establishBlock` | full precondition set; sets block fields; creates structure + ledger | source-verified |
| Valuation | `perennialBlockValueCents` | `max(1, round(acres × cost × costFactor))` | source-verified |
| Ledger | `postLedgerEntry` | one balanced `equipment`/`cash` posting; once per call | source-verified |
| Persisted state | `FieldState.perennialBlock`, `state.structures` | block + `PERENNIAL-<fieldId>` condition 100 | source-verified |
| Invariant | `assertCropAnimalCareState` | verifies crop id, training, day, load, history | source-verified |
| Observation | `perennialBlockView`, `get_perennial_status` | exposes block after creation | source-verified |

## Reachability result (CH-02, High)

On the shipped opening (`src/farmbench/engine/scenario.ts`: `F-001` 40 ac,
`STARTING_CASH_CENTS = 10_000_000`, `OPERATING_LINE_CENTS = 5_000_000`) the
cheapest cherry block is 73,600,000¢. The engine returns `INSUFFICIENT_FUNDS`
honestly and non-destructively, but the advertised establishment path cannot be
entered in a default scored run. See CH-02 in
[findings-and-fixes.md](findings-and-fixes.md).

## Occupancy gap (CH-07, Low)

`establishBlock`'s emptiness guard does not inspect `field.intercrop`, and
`plantIntercrop` does not refuse a field with a block. A cherry block can
therefore be established on a field that still carries an active companion
crop.

## Not findings on this stage

- `crop_id` alias is admitted at validation and read by the handler.
- A same-year re-establishment after removal is refused by
  `lastPerennialRemovalYearIndex`; the structure id is deterministic and
  `removeBlock` removes it.
