# Findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High finding was
established from source for the field-history entity.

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
