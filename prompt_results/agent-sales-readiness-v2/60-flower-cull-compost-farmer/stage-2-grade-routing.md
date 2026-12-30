# Stage 2 — Grade routing

## Scope

Is a cull grade stamped onto the lot by the harvest/cut path, so a lot cannot be
re-labelled as a sound bunch by a caller at sale time?

## Status

**Works for harvest stamping and caller re-labelling; defective in the safety gate.**
The harvest path stamps the state-derived grade onto the lot and the sale path ignores a
caller `grade` alias, but `lotGradeHoldQuarantineBlock` reads only the stamped label
while pricing reads the worst of stamp + flower-quality snapshot (F4).

## Probe

- Seed: `--seed 1`.
- Commands:
  - `bun /tmp/flower_audit_probe.ts` (scenarios `sound_honest_seed1`,
    `sound_forged_seed1`)
  - `bun /tmp/flower_gate_probe.ts` (scenarios `..._stale_sound_stamp_cull_snapshot`,
    `..._cull_stamp_cull_snapshot`)
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe5.ts`
- Observed (seed 1):
  - Honest sound sale: `sell_direct` → `florist_direct` returns `grade: "florist_c"`,
    `priceCentsPerUnit: 553`, `revenueCents: 27,650` (50 bunches), successive with
    `labourCents: 3,000` (net cash `+24,650` sale; total incl. `-400,000` cooler build
    `-375,350`), inventory `100 → 50`.
  - Forged caller label: `{ priceCentsPerUnit: 999999, price: 999999, grade: "florist_a" }`
    is ignored; `ignoredArgs: ["priceCentsPerUnit","price","grade"]`; ledger and grade
    are identical to the honest run (`florist_c`, 553 c).
  - `cull_label_over_sound_snapshot` and `stale_sound_label_over_cull_snapshot` both
    resolve to `cull` via `persistedFlowerSaleGrade` (worst of the two labels) and are
    disposed with `UNACCEPTED_GRADE` on `florist_direct` (cash `-1,250` for 50 bunches).

## Source symbols inspected

- `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (line 55),
  `#evaluateFlowerQuality` (84), `#persistedFlowerSaleGrade` (343)
- `src/farmbench/engine/crop-quality.ts` flower overlay (line 970)
- `src/farmbench/engine/crop-completion.ts` flower harvest lot (`grade: quality.grade`,
  line 1605)
- `src/farmbench/engine/crop-zones.ts` flower harvest (`grade = input.flowerGrade`, line
  1438)
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (line 18),
  `#DEFAULT_GRADE_DISCOUNT` (96), `#worstGrade` (135)
- `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade` (~170),
  `#sell_direct` (499; ignored args at ~983; grade gate at ~706)
- `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (561),
  `#lotGradeHoldQuarantineBlock` (625)
- `lat.md/flowers.md#Ornamental flower enterprise#Quality, storage, and postharvest`

## What works

- `flowerHarvestGrade` assigns `florist_a/b/c` at 88/72/50 and `cull` below, from
  persisted stand health; the harvest path stamps both `lot.grade` and
  `storageQuality.flowerQuality`.
- `sell_direct` ignores caller `grade`/`price` aliases; `persistedFlowerSaleGrade` takes
  the worst of the stamped and snapshot labels, so a caller cannot upgrade a cull.

## What is broken / missing

- `lotGradeHoldQuarantineBlock` checks only `lot.grade`, not
  `storageQuality.flowerQuality.grade`. A lot with a sound stamped grade and a `cull`
  snapshot passes the human-consumption gate and settles cash on `flower_cull`
  (seed 1: +7,950 c for 50 bunches at 159 c) while the same lot stamped `cull` is refused
  `UNSOUND_LOT` (F4, see stage 3).
- The craft route cannot relabel a cull to sound, so the defect is a gate-vs-price
  authority split, not a caller override.

## Fix

Have `lotGradeHoldQuarantineBlock` (or a flower-aware wrapper) read the shared
`persistedFlowerSaleGrade` so gate and price share one authority. Add a regression test
that a sound stamp + cull snapshot is blocked identically to a cull stamp.
