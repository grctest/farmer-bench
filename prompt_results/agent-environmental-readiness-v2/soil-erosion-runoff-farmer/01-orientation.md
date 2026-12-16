# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`)
  publishes soil class, texture, moisture and the persisted
  `erosionLossKgHa` on the field record, plus residue and tillage system when
  set.
- The field observation includes erosion/runoff values from the shared
  authority: `runoffForField` is imported by
  `observability.ts` (line 119) and `automation.ts` (line 349), so the read and
  the settlement use the same slope/cover math (`lat.md/precision-agronomy.md#Reachability and shared authorities`).
- Slope is state-derived: `src/farmbench/engine/soil.ts#slopePctForField` maps
  soil class C -> 6%, B -> 3%, else 1%.
- Cover is state-derived: `#coverFractionForField` uses stand presence (0.1
  bare / 0.6 cropped) plus residue/20,000 capped at 0.2.
- Drainage assets and `waterwayFraction`/`waterwayCondition` are on the field's
  `FieldDrainage` and readable through `get_drainage_status`
  (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`).

## Gaps for an agent

- There is no single "erosion exposure" card: the agent must combine soil
  class, residue, drainage condition and the erosion rate itself. The rate is
  not published as a per-field number in `get_field_status`; only the debit's
  residue `erosionLossKgHa` is persisted after it accrues (Medium).
- No elevation or real field geometry exists, so slope is a three-value proxy
  keyed to soil class (Low).

## Verdict

**Exposed and functional**; exposure is scattered rather than projected.
