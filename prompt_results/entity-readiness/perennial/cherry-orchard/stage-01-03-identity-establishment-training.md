# Stages 1–3: identity/catalog exclusion, establishment, training system and crop load

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. All evidence below is **source-verified** unless labelled otherwise.

## Stage 1 — Identity, catalog exclusion and discovery

### Evidence matrix

| Item | Public surface / schema | Handler & engine | Source symbol (file:line) | Evidence |
|---|---|---|---|---|
| cherry profile | `get_perennial_profiles` (phase `*`, read-only) | `PERENNIAL_PROFILES.cherry` | `src/farmbench/engine/perennial-blocks.ts:134-149` | source-verified |
| admission | `establish_perennial_block` (`cropId`/`crop`/`crop_id`) | `isPerennialCropId` / `isTrainingSystem` | `perennial-blocks.ts:236-243` | source-verified |
| annual exclusion | `plant_field` rejects block fields | `CROP_IDS` has no orchard id | `src/farmbench/catalog/schemas.ts:43-61`; `src/farmbench/tools/registry/field-work.ts:291-299` | source-verified |
| registry | one entry per name | `perennialBlockToolEntries` order 147+ | `src/farmbench/tools/registry/perennial-blocks.ts:137-590`; `registry.ts:155` | source-verified |
| availability | phase `M/A/E`, domain `field_work` | no `available`/`prerequisite` predicate | `registry.ts:747-771` | source-verified |

### Trace
- `get_perennial_profiles` maps every profile entry and returns `cropId`, `bearingAgeYears`,
  care windows, cost, yield, price, `noMonetizationPath` and `trainingSystems`
  (`registry/perennial-blocks.ts:468-512`). Display facts come from the catalog constant, not the
  caller.
- `CROP_IDS` (`schemas.ts:43-61`) contains no `cherry`, so `isCropId('cherry')` is false and the
  catalog-validated planting path cannot accept it. `plant_field` additionally rejects a field that
  already carries a block with `PRECONDITION_FAILED / BLOCK_FIELD_OCCUPIED`
  (`field-work.ts:291-299`).
- Nine perennial tool names each appear exactly once in `src/farmbench/tools` (counted with grep);
  `TOOL_BY_NAME` would throw on a duplicate (`registry.ts:643-652`).
- **Gap:** the profile's `chillHours` (cherry = 1000) is never read by any engine code. The only
  chilling-hour consumers are for annual crop stands (`agronomy.ts:1096-1166`,
  `phenology.ts:134,595`). This is recorded as finding CH-A.

**Stage 1 verdict: fully functional for exposure/discovery, with one dead profile field (CH-A).**

## Stage 2 — Establishment and block creation

### Evidence matrix

| Item | Detail | Source symbol (file:line) |
|---|---|---|
| tool | `establish_perennial_block`, phase `M/A/E` | `registry/perennial-blocks.ts:138-237` |
| handler | `establishBlock(state, fieldId, cropId, trainingSystem, clock)` | `perennial-blocks.ts:328-428` |
| preconditions | unknown field / product / occupied / occupied-enterprise / cash | `perennial-blocks.ts:335-359` |
| block record | `establishedYearIndex`, `establishedDay`, `cropLoadPct = target`, `yieldHistory: []` | `perennial-blocks.ts:368-387` |
| structure | `PERENNIAL-<fieldId>` condition 100, resale = block value | `perennial-blocks.ts:246-248`, `401-408` |
| ledger | debit `equipment`, credit `cash`, once | `perennial-blocks.ts:388-400`; cash rebalance `416-419` |
| rollback | pure function returns `{ok:false}`; registry returns original state | `registry/perennial-blocks.ts:229-234` |
| owner-hour gate | `PERENNIAL_OWNER_HOURS.establish = 4` | `registry/perennial-blocks.ts:31-33,42-64,67-87` |

Trace: a rejected establishment returns the caller's unchanged `state` (no ledger, no structure,
no field mutation). A successful establishment appends exactly one structure and one balanced
ledger entry. Owner hours are charged after success (`registry/perennial-blocks.ts:230-233`).

**Stage 2 verdict: fully functional.**

## Stage 3 — Training system and crop load

### Evidence matrix

| Item | Detail | Source symbol (file:line) |
|---|---|---|
| systems | `open_center`, `vertical_shoot`, `pergola`, `spur_pruned` | `perennial-blocks.ts:206-224` |
| factors | yield 1/1.08/1.15/0.96, cost 1/1.05/1.18/0.92 | `perennial-blocks.ts:214-224` |
| cost effect | `perennialBlockValueCents` multiplies by `costFactor` | `perennial-blocks.ts:251-264` |
| yield effect | `harvestBlock` multiplies quantity by `yieldFactor` | `perennial-blocks.ts:888-899` |
| thin schema | `cropLoadPct` number, `fieldId`/`field_id` | `registry/perennial-blocks.ts:281-308` |
| thin validation | finite, 0–100; window 105–165; once/year | `perennial-blocks.ts:491-499` |
| overload penalty | applied in `perennialBlockFactor` from persisted load | `perennial-blocks.ts:1287-1290` |

Trace: training factors change both the establishment structure/ledger value and the harvested
quantity, so they are effective, not cosmetic. `thinFruit` persists `cropLoadPct` on the block via
`applyBlockWork` (`perennial-blocks.ts:507-520,524-557`), and the overload penalty is read back from
that persisted value at harvest, so a caller cannot label its way past the penalty. Setting a load
at or below target legitimately avoids the penalty (no under-load penalty exists).

**Stage 3 verdict: fully functional.**
