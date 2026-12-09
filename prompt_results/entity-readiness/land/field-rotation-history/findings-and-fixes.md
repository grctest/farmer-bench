# Findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High finding was
established from source for the field-history entity in the original pass; the
enhancement pass adds one Critical invariant collision (NEW-01).

> Enhancement pass dispositions: F-01 to F-06 all re-verified against current
> source and **confirmed** (F-06 with a line-range precision correction); none
> invalidated or superseded. NEW-01 is new. See the summary at the end.

## F-01 (Medium) — Rotation diversity index is not consequential

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/field-history.ts:223` `rotationDiversityAdvisory`
  (and `:202` `rotationDiversityIndex`; the only non-test reference is a label
  string in `runner/lifecycle-drivers-environmental.ts:1746`).
- **Why it matters:** the doc advertises a diversity bonus/credit, but no
  production path consumes the index, so a diversified rotation earns nothing
  over monoculture from this metric.
- **Exact fix:** consume `rotationDiversityIndex` in the field quality settlement
  (`agronomy.ts` management quality) or surface it in `get_field_status`
  (`observability.ts:~1077`) and price it.
- **Positive regression:** a 3-crop rotation yields a strictly higher
  diversity index than continuous corn and the index is visible in
  `get_field_status`.
- **Negative regression:** a monoculture history returns `0` and no NaN; an
  empty history returns `undefined` (not `0`).
- Re-verified: `field-history.ts:202,223` (source-verified); the only non-test
  reference is still the label string at `runner/lifecycle-drivers-environmental.ts:1746`.

## F-02 (Medium) — Planting-time rotation quality seed is dead

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/field-history.ts:644` `plantingRotationQuality`,
  `:669` `withPlantingHistoryQuality`.
- **Why it matters:** the intended "prior harvests price the next season at
  planting" path (`initialQuality`) is never invoked, so the legume predecessor
  *quality* credit (`:61-74`) is unreachable; only the harvest-time N credit is live.
- **Exact fix:** call `withPlantingHistoryQuality` from the planting handler
  (`registry-work-order-planting.ts` around the `plant_field` mutation) so
  `initialQuality` is set from persisted history.
- **Positive regression:** planting corn after soybean seeds `initialQuality >
  planting corn after corn`.
- **Negative regression:** a field with empty history seeds `initialQuality = 1`
  and no extra history row is appended for an existing `(cropId, yearIndex)`.
- Re-verified: `field-history.ts:644,669` (source-verified); all callers remain
  test-only. Improved fix: `initialQuality` itself has no consumer anywhere in
  `src/` (grep: only `field-history.ts:636,680`), so wiring
  `withPlantingHistoryQuality` alone changes no quality variable. The consumer
  must be added too, e.g. fold `initialQuality` into `plantingFitness` in
  `crop-completion.ts#applyPlantCompletion` (`:826`) where the other planting
  fitness factors are multiplied. Note the harvest path
  `crop-completion-harvest.ts:150-170` updates an existing `(cropId, yearIndex)`
  row in place, so the seeded planting row does receive its yield and does not
  suppress the harvest record. Regression to add: planting then harvesting the
  same crop-year yields exactly one row with a yield, not two rows.

## F-03 (Low) — Zone-keyed `FieldState` write helpers unused

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/field-history.ts:408` `withFieldAndZoneHistory`,
  `:444` `withFieldAndZoneHistoryOncePerCropYear`.
- **Why it matters:** the live zone path is `appendZoneHistory` +
  `withFieldZoneHistories` (`crop-zone-commit.ts:502`); the `FieldState`-keyed
  variant is dead, which can mislead future maintainers into thinking it is the
  authority.
- **Exact fix:** delete the unused pair, or route `mirrorHarvestZoneHistories`
  through it to make it the single writer.
- **Positive regression:** harvesting a zone updates that zone's series once.
- **Negative regression:** re-harvesting the same crop-year does not append a
  duplicate zone entry.
- Re-verified: `field-history.ts:408,444` (source-verified); no caller outside
  `field-history.ts`. The live zone path remains `crop-zones.ts:1219`
  `appendZoneHistory` + `crop-zone-commit.ts:502` `mirrorHarvestZoneHistories`.

## F-04 (Low) — `ZonedHistoryStore` helpers have no tick wiring

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/field-history.ts:282` `withZonedHistory`,
  `:314` `mergeZonedStoreToFieldHistory`, `:497` `rotationPenaltyForZonedStore`.
- **Why it matters:** documented as "pure store helpers only"; if intended to be
  live, they are not. No production caller exists.
- **Exact fix:** either wire them into a persistence seam or remove them; if
  kept, mark advisory-only in `lat.md/land-water.md`.
- **Positive regression:** a store round-trips through
  `mergeZonedStoreToFieldHistory` to the same field history as
  `mergeFieldZoneHistoriesToField`.
- **Negative regression:** an empty store yields an empty merge.
- Re-verified: `field-history.ts:282,314,497` (source-verified); no production
  caller for the store helpers. `lat.md/land-water.md:57` already describes them
  as pure advisory store helpers, so the doc/source pair is consistent.

## F-05 (Medium) — Rotation penalty not observable before planting

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/observability.ts:1077` (`get_field_status`)
  and `src/farmbench/tools/registry-work-order-planting.ts:1420-1440`.
- **Why it matters:** the agent sees raw history but not the numeric
  `penaltyFactor`, the diversity index, or `zoneHistories`; the planting gate
  returns only `accepted` + reasons. This is material agent friction for planning.
- **Exact fix:** add `rotation: { penaltyFactor, diversityIndex, yearsSince,
  nextCropInterval }` and `zoneHistories` to `get_field_status`, and include
  `penaltyFactor` in the non-strict planting response.
- **Positive regression:** `get_field_status.rotation.penaltyFactor` equals
  `rotationAcceptance(...).penaltyFactor` for the same history/crop/year.
- **Negative regression:** empty history reports `yearsSince = null` and
  `penaltyFactor = 1`.
- Re-verified: `observability.ts:1077-1083` still publishes only `fieldHistory`;
  grep over `src/farmbench/tools` finds no `zoneHistories` or `penaltyFactor`,
  and `registry-work-order-planting.ts:314-331` emits only a warning string in
  the non-strict path (source-verified).

## F-06 (Medium) — NaN penalty for zero-interval crop replanted same year

- **Evidence class:** source-verified (arithmetic)
- **Symbol:** `src/farmbench/engine/field-history.ts:177-180`.
- **Why it matters:** for `requiredIntervalYears === 0` (e.g. `cover_mix`,
  `crop-quality.ts:1643`) and `yearsSince === 0`, the expression
  `Math.max(0, 0/0) * 0.12` is `NaN`, so `penaltyFactor` becomes `NaN`. This
  propagates through `zonedRotationPenaltyFactor` into `agronomy.ts:2035`
  management quality and could poison yield/quality state with a non-finite value.
- **Exact fix:** guard the interval term:
  `const intervalPenalty = yearsSince === null || requiredIntervalYears <= 0 ? 0 : Math.max(0, (requiredIntervalYears - yearsSince)/requiredIntervalYears) * 0.12;`
- **Positive regression:** `rotationAcceptance({ history:[cover_mix@Y], cropId:'cover_mix', currentYearIndex:Y })` returns a finite `penaltyFactor` in `[0.7, 1]`.
- **Negative regression:** the same call with `requiredIntervalYears = 3` and a
  one-year gap still returns the documented interval penalty.
- Re-verified: `field-history.ts:174-180` (source-verified arithmetic; the
  original cited `:177-180`). The zero row is `cover_mix: 0` at
  `crop-quality.ts:1658` (the table starts at `:1643`). `Math.max(0.7, NaN)`
  is `NaN`, so the floor does not sanitise it. Reachable through
  `zonedRotationPenaltyFactor` at `agronomy.ts:2035` only when a zone's own
  series already contains the same crop-year, and through any direct caller of
  `rotationAcceptance` (e.g. the strict planting gate compares only
  `accepted`, so the NaN is not surfaced there).

## NEW-01 (Critical) — Same-year second crop makes field history fail its own invariant

- **Evidence class:** source-verified (reachability from code paths; runtime not
  re-probed)
- **Symbol:** `src/farmbench/engine/state/invariants-extra.ts:1975`
  `assertHistoryAndGradedLots` (`years.has(entry.yearIndex)` throws), fed by
  `src/farmbench/engine/crop-operations.ts:1432-1443` (cover termination writes
  `cover_mix@yearIndex`) and `src/farmbench/engine/crop-completion-harvest.ts:150-170`
  `withHarvestHistoryOncePerCropYear` (dedupes only on `(cropId, yearIndex)`).
- **Why it matters:** the field-history invariant requires at most one row per
  `yearIndex`, but the writers only dedupe per `(cropId, yearIndex)`. Terminating
  a cover crop in spring and harvesting the following cash crop in the same
  crop year writes two rows with the same `yearIndex` (`cover_mix` then the cash
  crop). The invariant then throws: in the dispatcher the call is rejected as
  `VALIDATION_ERROR`/`INVARIANT_VIOLATION` (`dispatcher.ts:1519-1534`), and in
  the scheduler/Night path (`scheduler/index.ts:1460`, `tick.ts:116-118`) the
  throw is uncaught, so a completed harvest can fault the run. The same shape
  arises for any two-crops-in-one-year sequence (e.g. wheat then double-crop
  soybean) and for `remove_perennial_block`, which appends without any dedupe
  (`perennial-blocks.ts:1225-1234`).
- **Exact fix:** make the field-history year key authoritative in the writers:
  have `withFieldHistory` replace an existing row with the same `yearIndex`
  (latest crop wins, matching `mergeFieldZoneHistoriesToField` and the
  invariant) instead of blind-appending; or, if two crops per year must be
  retained, relax the invariant to `(cropId, yearIndex)` uniqueness plus
  ordering (as the zone series already does at `:1989-2008`) and update
  `mergeFieldZoneHistoriesToField` so it does not collapse them. Choose one
  authority; do not leave writer and invariant disagreeing.
- **Positive regression:** terminate `cover_mix` and harvest a cash crop in the
  same `yearIndex`; `assertStateInvariants` passes and the cash crop's harvest
  row is present.
- **Negative regression:** a genuinely duplicated `(cropId, yearIndex)` row (or,
  under the retain-both design, an out-of-order zone row) is still rejected.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F-01 | Confirmed (source-verified, `field-history.ts:202,223`) |
| F-02 | Confirmed (source-verified, `field-history.ts:644,669`); fix improved - `initialQuality` also needs a consumer |
| F-03 | Confirmed (source-verified, `field-history.ts:408,444`) |
| F-04 | Confirmed (source-verified, `field-history.ts:282,314,497`) |
| F-05 | Confirmed (source-verified, `observability.ts:1077-1083`) |
| F-06 | Confirmed (source-verified arithmetic, `field-history.ts:174-180`) |
| NEW-01 | New (Critical, source-verified reachability) |

Counts: confirmed 6, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-FIELDHIST` - Same-year double crop accepted; ordering still enforced. Source: `engine/field-history.ts; engine/state/invariants-extra.ts`. Test: `tests/unit/engine/enh-field-history-invariant.test.ts`.
- `FIX-PERENNIAL-NAV` - Perennial block structure not sellable while live; lien/harvest guards. Source: `engine/perennial-blocks.ts; tools/registry/structures.ts`. Test: `tests/unit/engine/enh-perennial-block-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
