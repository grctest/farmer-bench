# Findings and fixes

Re-derived 2026-12-29 from the current tree for the `apple` perennial block.
Evidence class: `source-verified` only — runtime was not re-probed.

Ranking: Critical (core-loop blocker, state corruption, harness crash or money
mint), High (advertised capability dead, materially misleading, economically
exploitable or major compliance gap), Medium (partial mechanic, hidden state or
material agent friction), Low (localized schema/document/helper drift).

No Critical or High findings were confirmed on the `apple` block path. Three
Low findings follow.

---

## FY-APP-01 (Low) — Block structure NAV is condition-worn, not undepreciated

**Evidence:** `source-verified`.

**Claim expected by the audit scope:** the `PERENNIAL-<fieldId>` structure
contributes to `computeNav` undepreciated.

**Reality:**

- `src/farmbench/engine/perennial-blocks.ts#establishBlock` (L466–477) creates
  the `PERENNIAL-<fieldId>` structure at condition 100 with
  `resaleValueCents = perennialBlockValueCents(...)` and no
  `fullResaleValueCents` stamp.
- `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  (L15–33) runs on every Night whose `day % 30 === 0` and calls
  `applyStructureConditionWrite` on **every** structure, including
  `PERENNIAL-*`, subtracting 0.5 condition points per month. That stamps
  `fullResaleValueCents` and re-prices `resaleValueCents` to
  `full * condition / 100`.
- `src/farmbench/engine/scoring.ts#structureNavBasisCents` (L458–465) returns
  `fullResaleValueCents` when stamped; `structureWriteDownCents` (L467–487)
  returns the negative condition delta and is summed into
  `environmentalQualityBreakdown` (`structureConditionCents`, L600–603), which
  is itself included in `computeNav` (L1022, L1060). The net NAV contribution
  is therefore the condition-adjusted resale, not the establishment cost
  (about 94% of it after 12 monthly ticks in one 365-day year).
- `perennialBlockValueCents` JSDoc (`perennial-blocks.ts` L276) and
  `perennialBlockView`'s `netBookValueCents` JSDoc (L1547) still describe this
  as "Undepreciated establishment cost".

**Impact:** the block still carries an asset and removal credits the same
carried resale (`removeBlock` L1371–1389 uses `structure.resaleValueCents`), so
there is no double count or money mint. The design description and the actual
NAV trajectory disagree by about 6% per year, which matters for a multi-year
capital play.

**Fix:** pick one authority.

- Option A (preserve the prompt's undepreciated capital-asset design): exclude
  block structures from generic wear in
  `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  (skip `structure.id.startsWith('PERENNIAL-')`), or give
  `establishBlock` a `fullResaleValueCents` and re-run the same condition write
  only for repairable wear.
- Option B (keep wear): reword `perennialBlockValueCents` and
  `perennialBlockView.netBookValueCents` JSDoc plus `lat.md/crops.md` §
  "Orchard and perennial husbandry" to say the structure is carried at
  condition-adjusted resale.

**Regression scenarios:**

- Positive: establish a 1-acre `apple` block; run 12 Night ticks; assert
  `computeNav().structures + environmentalQuality.structureConditionCents`
  equals the undepreciated 1,800,000¢ (Option A) or the 94% worn resale
  (Option B), consistently with `removeBlock().data.salvageValueCents`.
- Negative: after 12 Night ticks, `removeBlock` must credit exactly the carried
  structure resale once and must not post a second ledger move or leave a
  `PERENNIAL-*` structure behind.

---

## FY-APP-02 (Low) — `establishBlock` emptiness guard omits an active intercrop

**Evidence:** `source-verified`.

**Reality:**

- `establishBlock` (`perennial-blocks.ts` L418–435) refuses only
  `fishPondForField`, `field.cropStand`, `field.enterpriseUse` and
  `field.energyUse`; it does not inspect `field.intercrop`.
- `plantIntercrop` (`src/farmbench/engine/intercropping.ts` L163–195) has no
  `field.perennialBlock` guard, and `plant_intercrop` in
  `src/farmbench/tools/registry/intercropping.ts` (L40–43) simply forwards.
- Therefore a field with an active companion crop can still be planted to an
  apple block, and a block field can be planted to a companion, even though the
  field is not empty.

**Impact:** hidden co-occupancy: forage and a covered companion persist on a
field being managed as an orchard. No cash or lot mint, but the "empty field"
establishment precondition is not enforced.

**Fix:** add `field.intercrop !== undefined &&
field.intercrop.terminatedYearIndex === undefined` to the `establishBlock`
occupancy guard, and add `field.perennialBlock !== undefined` →
`FIELD_OCCUPIED` to `plantIntercrop` (or its handler).

**Regression scenarios:**

- Positive: plant a companion on an empty field, then call
  `establish_perennial_block` → must fail `FIELD_OCCUPIED` with no ledger move
  or structure.
- Negative: establish an apple block, then call `plant_intercrop` → must fail
  with a specific code and leave `field.intercrop` undefined.

---

## FY-APP-03 (Low) — Schema parity gaps for `sell_perennial_fruit` and `record_block_yield`

**Evidence:** `source-verified`.

**Reality:**

- `sell_perennial_fruit`
  (`src/farmbench/tools/registry/perennial-blocks.ts` L452–467) has no
  hand-written `inputSchema` and no entry in `REQUIRED_TOOL_ARGS` in
  `src/farmbench/tools/registry.ts` (L603–612). Its generated closed schema
  includes `lotId`/`lot_id` through `COMMON_TOOL_ARG_KEYS`
  (`input-schema-fallbacks.ts` L1392–1430) but does not require one; a call
  omitting the lot passes validation and only fails in the handler as
  `NO_SUCH_LOT`.
- `record_block_yield` (L471–530) requires `fieldId` in its schema but not
  `yieldScore`; a missing score becomes `NaN` and returns `PRECONDITION_FAILED`
  rather than `VALIDATION_ERROR`.

**Impact:** the dispatcher lets an under-specified call through and the
rejection code is less specific than the shared validation contract. The
handler is non-destructive, so there is no mint or state risk.

**Fix:** add
`sell_perennial_fruit: [['lotId', 'lot_id']]` and
`record_block_yield: [['fieldId', 'field_id'], ['yieldScore']]` to
`REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts`, or declare the
corresponding `allOf` alternatives in the tool entries.

**Regression scenarios:**

- Positive: `sell_perennial_fruit` with `lotId` settles the fruit lot once and
  consumes it; `record_block_yield` with a valid `yieldScore` in `[0, 1]`
  records one advisory entry.
- Negative: calling either tool with the required economic argument omitted
  returns `VALIDATION_ERROR` before dispatch and mutates nothing.

---

## Notes that were checked and are not findings

- **Documented-but-false age-based salvage:** no current doc, README, CHANGELOG
  or tool description claims removal salvage is age-based. The removal tool
  description explicitly says "(no age adjustment)"; `removeBlock` has no age
  term and reports `salvageBasis: 'structure-resale'`. No documentation defect
  remains.
- **`THIN`/`PRUNE` once-per-year guards:** `lastPruneSeasonStartYear` is a
  wrap-safe season identity and `lastThinYearIndex` is a crop-year identity;
  both survive a year boundary in persisted field state.
- **P-01..P-04 remediation notes:** the byte-level claims in the prompt's
  "current implementation notes" were spot-checked in current source; no open
  issue was re-reported.

