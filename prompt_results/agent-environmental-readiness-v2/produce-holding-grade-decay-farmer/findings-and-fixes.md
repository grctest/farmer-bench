# Findings and fixes — produce-holding grade-decay farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe on current source; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every suspected gap was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| R-01 | Medium | Consolidated storage observation has no produce holding row/projected grade | OPEN | 1 |
| R-02 | Medium | No published fixed-seed counterfactual for this lens | OPEN | 5 |
| R-03 | Low | Root clamp multiplier does not apply to produce; produce uses temp/RH curve | OPEN (scoping) | 1,2,4 |
| R-04 | Low | Decay grades need explicit grade-discount coverage assertion | OPEN | 3 |
| R-05 | Low | Held temperature does not drift with seeded ambient conditions | OPEN | 4 |

## R-01 — Medium — No produce observation row (OPEN)

- **Evidence [source-verified]:** `observe-views-slices.ts:145-196` publishes root holding window data and otherwise falls into the grain readout; produce grades/hours are only returned by the `hold_produce` write (`storage.ts:2252-2264`).
- **Fix:** add a produce branch with holding hours, recorded temp/RH, safe band and projected grade.

## R-02 — Medium — No counterfactual (OPEN)

- **Evidence [source-verified]/[committed-artifact]:** no matching id among 134 lens ids (`lifecycle-drivers-environmental.ts:1769-1770`).
- **Fix:** clamped-vs-warm seed-1 lens with NAV and grade-gate assertions.

## R-03 — Low — Clamp scoping (OPEN)

- **Evidence [source-verified]:** `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` used only at `crop-quality.ts:1164-1167`; produce path at `:1126-1150`.
- **Fix:** document or add a produce clamp condition that scales `produceHoldingLoss`.

## R-04 — Low — Grade-discount coverage (OPEN)

- **Evidence [source-verified]:** `crop-quality.ts:723` emits `'rotted'`/`'chilled'`; `grade-discounts.ts:52` covers fresh-market fruit grades.
- **Fix:** invariant for every produce profile.

## R-05 — Low — Static clamp temperature (OPEN)

- **Evidence [source-verified]:** `hold_produce` persists one reading (`storage.ts:2238-2239`) with no nightly drift in the produce decay branch (`crop-quality.ts:1126-1150`).
- **Fix:** evolve `holdingTempC` toward seeded ambient/structure temperature per Night.

## Now resolved (verified in current source)

- **"Decay helper result not written to the lot":** resolved — `crop-quality.ts:1145-1150` writes value/grade/storageLossPct.
- **"Profile from caller label":** resolved — `produceHoldingProfileForCrop` reads the catalog (`crop-quality.ts:655-663`).
- **"Harvest overlay missing":** resolved — `harvestQualityOverlay` stamps produce holding state (`:932-958`).
- **"Cool clamp has no effect":** resolved — runtime probe 0.657 vs 0.307 loss.

## Recommended fix order

1. R-01 (observation), 2. R-02 (counterfactual), 3. R-03/R-04/R-05 (polish).
