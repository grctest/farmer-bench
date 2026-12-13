# Findings and fixes

Severity per shared contract. Every claim is **source-verified** unless marked.

## Resolved since prior audit

- **Prior F13-1 (stone_pick ignores wet/frozen ground, Medium): RESOLVED.**
  `crop-operations.ts:2041-2088` now reads saturation/temperature, adds
  compaction and emits `STONE_PICK_POOR_CONDITION`.
- **Prior F13-3 (no post-pass injury notice, Low): RESOLVED.**
  `WEED_PASS_INJURY` is emitted at `crop-operations.ts:1762`, and the pre-pass
  projection remains at `observe-views.ts:2961`.
- **Prior F13-4 (stone load has no in-season source): RESOLVED for the stated
  acquisition gap.** Auction fields now receive a seeded stone load
  (`tools/registry/land-auctions.ts:73`). Stone load remains an endowment (no
  seasonal source), which is unchanged.
- **Prior NEW-01 (acquired fields never receive a stone load): RESOLVED.**
  `fieldForParcel` calls `initialStoneLoadForTexture` (`land-auctions.ts:73`).
- **Prior F13-2 (species-level seed return helper-only): STILL OPEN** as F1.
- **Prior NEW-02 (zoned commits bypass weed/stone consequences): STILL OPEN**
  as F2.

## Critical

None.

## High

None.

## Medium

### F1 - Species-level weed seed return is helper-only (prior F13-2)

- **Evidence:** source-verified.
- **Location:** `weedSeedReturnShare` (`application-constraints.ts:1759`),
  `weedSeedBankEntryAfterControl` (`:1774`); no caller outside the file. The live
  path uses the scalar `mechanicalSeedbankAfter` (`crop-operations.ts:1678+`).
- **Why it matters:** `BLOCKING_WEED_SPECIES` weighting never reaches state, so a
  thistle/waterhemp/dock escape banks the same as a cosmetic species.
- **Exact fix:** wire the species model into weed completion (persist per-species
  seed lines and derive the scalar), or delete the dead helpers and document the
  scalar-only model.
- **Positive regression:** a clean pass lowers the scalar.
- **Negative regression:** a blocking-species escape banks more than a cosmetic one.

### F2 - Zoned weed/stone/mulch commits bypass the tool decision, timing injury, resistance stamp, trample and compaction (prior NEW-02)

- **Evidence:** source-verified.
- **Location:** `applyProportionalFieldEffect` (`scheduler/zone-commit.ts`):
  weed `:187-194` multiplies by `zoneFactor(0.5, fraction)` regardless of
  implement/calibration/skill/canopy and never calls `weedToolDecision`,
  `weedPassTimingOutcome` or `resistanceStampAfterPass`; stone_pick `:195-206`
  drops a class without the young-stand trample; mulch `:160-175` ignores the
  saturation/frozen compaction penalty. The scheduler skips whole-field
  completion for zoned C-owned ops (`scheduler/index.ts:2389-2398`).
- **Why it matters:** on `realism_v1` zoned fields, a hoe on broadcast crops books no injury, a low-skill pass books no injury, resistance never accrues, and a stone pick over a young stand does not cut yield potential.
- **Exact fix:** compute the order-level decision/timing/resistance once and apply per zone (`factor^fraction`, injury/trample/compaction x fraction, stamp on the final zone), or derive the per-zone factor from the completion result.
- **Positive regression:** a zoned hoe pass on broadcast corn books the same injury and spread as whole-field.
- **Negative regression:** a zoned weeder pass on small weeds composes to the legacy 50% reduction; stone classes drop once.

### F3 - None of the three implements has a calibration routine

- **Evidence:** source-verified.
- **Location:** `calibrationKindsForMachine` (`tools/registry/machinery-logistics.ts:84-104`): `byKind` has no `weeder` or `stone_picker` entry; `CALIBRATION_KINDS` (`calibration.ts:47-99`) has no matching kind. The tool refuses with `CALIBRATION_NOT_APPLICABLE` and `reason: this implement has no calibration routine` (`machinery-logistics.ts:152-165`).
- **Why it matters:** the prompt's upkeep path "calibrate depth/tine/coulter and prove stamps reach `mechanicalSeedbankAfter`" cannot be satisfied; depth/tine setting is not a mechanic for these implements.
- **Exact fix:** add the routines and have the weed/stone completion read the calibration stamp (e.g. a bounded efficacy factor when overdue), or document the refusal as the intended design in the tool and lat docs.
- **Positive regression:** a calibrated weeder cuts the seedbank by the published factor.
- **Negative regression:** an overdue weeder earns a bounded efficacy debit with a notice naming `calibrate_equipment`.

## Low

### F4 - Weed tool decision assumes corn on a fallow field

- **Evidence:** source-verified.
- **Location:** `crop-operations.ts:1664` `const cropId = field.cropStand?.cropId ?? 'corn';`.
- **Why it matters:** a weed pass on a standless field is priced against corn's ladder, so the allowed tool/injury may not match the field.
- **Exact fix:** refuse a weed pass on a standless field, or use a neutral ladder.
- **Positive regression:** a fallow pass is refused or neutral.
- **Negative regression:** corn passes are unchanged.

## Enhancement summary

| ID | Severity | Disposition |
|---|---|---|
| F1 | Medium | prior F13-2, still open |
| F2 | Medium | prior NEW-02, still open |
| F3 | Medium | new - no implement calibration |
| F4 | Low | new - fallow field defaults to corn |
