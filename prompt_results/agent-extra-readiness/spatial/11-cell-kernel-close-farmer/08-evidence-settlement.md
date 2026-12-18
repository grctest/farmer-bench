# Stage 8 — Evidence and settlement

**Question:** does the closed `q_day` reach zone means, field quality and NAV in a fixed-seed year, or
is the whole close cosmetic?

Design anchor: `lat.md/scoring.md` / `lat.md/spatial-realism.md#Parallel determinism and caching` —
closed quality must reach scoring; `lat.md/spatial-internals.md#Cell kernels` — one uniform zone
matches the scalar oracle.

## What works (source-verified)

- Zone means: `closeNightChunks` rolls every zone's closed cells into `qDayByZone` and a acres-weighted
  `fieldQDay` via `qDayRollup` (`grid-tick.ts:1473-1482,1507-1509`; helper
  `spatial-nutrients-spray-health.ts#qDayRollup:1203-1227`). They land in canonical
  `state.gridQuality.fields[fieldId]` (`:1733-1740`) and the grid receipt/stats
  (`GridFieldStats.qDayByZone`, `nutrientQByZone`, `fieldQDay`, `:200-213,1741-1754`).
- Field quality: `gridQualityFactorFor` (`grid-tick.ts:274-287`) is consumed by whole-field harvest
  (`crop-completion-harvest.ts:658-674`), flower cuts (`crop-completion.ts:1429-1444`) and
  observation explains (`observe-views.ts:3003`). `gridLiveChecksum` (`:295-319`) hashes live bytes so
  a dropped zone write or close changes it immediately.
- NAV (standing crops): `zoneCropValues` (`realism/zone-nav.ts:17-69`) multiplies growing and
  perennial zone-stand marks by `qDayByZone[zoneId]`; live caller `scoring.ts#cropAssetValues:1469`
  folds it into the scored growing/perennial buckets. This is a real, non-cosmetic settlement effect
  on realism fields.
- The close is deterministic and replayable: seeded draws keyed by `(seed, day, phase, chunk, cell)`
  (`lat.md/spatial-internals.md#Cell addressing and hashing`), and the mid-season snapshot round-trip
  is covered by `tests/unit/engine/grid-tick-wiring.test.ts:783-834` (read, not executed).

## What is broken or missing

- **F2 [High] — terminal NAV for harvested zoned crops is disconnected from the close.** Realism
  fields always carry zones (`lat.md/spatial-realism.md#Field zones`; `scenario.ts:729-730`).
  `advanceZoneTick` accrues quality from caller-supplied inputs defaulting to 1
  (`crop-zones.ts:800-818`), and `harvestZone` prices the lot from `stand.cumulativeQuality`
  (`crop-zones.ts:1311-1333`) while `settleZonedHarvest` never reads `gridQuality`
  (`crop-zone-commit.ts:307-614`). `gridQualityFactorFor` has no caller in either zoned path
  (grep: only whole-field `crop-completion*.ts` and `observe-views.ts`). Once a field is harvested,
  its standing-crop mark (the only q_day-linked NAV) goes to zero, so a season that sells its crop
  can end with `q_day` having **no terminal NAV effect at all**. The close is not cosmetic in general,
  but it cannot change the dominant decision (zoned harvest grade/value).
  Fix: in `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`, read
  `state.gridQuality?.fields[field.id]?.qDayByZone[zone.id] ?? qDay` and apply it as a bounded
  multiplier to `valueFactor` and/or `biologicalYieldPerAcre` (mirror
  `crop-completion-harvest.ts:658-674`), and/or feed the same factor into
  `src/farmbench/engine/crop-zones.ts#advanceZoneTick` quality inputs so zone stands develop with the
  closed truth instead of neutral defaults.
- **F1 [High]** — even the effect that *does* exist is hidden from the agent during interactive
  phases (stage 1): M/A/E `lastStats` carry `qDayByZone: {}` / `fieldQDay: 1`.
- **F5/F6 [Low]** — the bounded close receipt (channel means, sampled cells) has no public agent tool
  and is not persisted across resume, so the agent cannot audit *why* `q_day` moved.
- **not-re-probed:** no fixed-seed year was played. Static chain above is the evidence.

## Fix

See `findings-and-fixes.md` F1/F2/F5/F6 for exact symbol-level changes.

**Evidence:** source-verified with chains
`closeNightChunks`→`qDayRollup`→`state.gridQuality`→`zoneCropValues`→`scoring.ts#cropAssetValues`
and absence-of-caller proof for the zoned harvest path.
