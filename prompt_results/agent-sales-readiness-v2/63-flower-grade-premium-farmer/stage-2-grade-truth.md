# Stage 2 - Grade truth from lot

Is the florist grade stamped onto the lot by harvest/cut quality, and does the sale read
that stored field rather than a caller argument?

- Probe command (intended): `bun run farmbench smoke --seed 1`, harvest a flower stand,
  read the lot grade, then `sell_direct` with `grade: "florist_a"` on a `florist_c` lot.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` :55-79,
  `#evaluateFlowerQuality` :85-130, `#advanceFlowerQuality` :153-209,
  `#persistedFlowerSaleGrade` :240-255.
- `src/farmbench/engine/crop-quality.ts` - harvest stamp :873-903 (grade from
  `evaluateFlowerQuality`), Night decay :1240-1320 (grade downgraded monotonically,
  quantity and value written down).
- `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade` :163-199,
  `#finishedGoodSaleGrade` :142-161.
- `src/farmbench/tools/registry/markets.ts` :193-197 (flower grade on the spot path).

## Verdict: works

- The grade is computed from persisted stand condition (cumulative quality, infection,
  hail, frost, water stress, delay, heat days) at cut and written to the lot snapshot
  (`grade: flower.grade`).
- Night decay only moves the grade down the published ladder and writes `grade`,
  `quantity` and `valueCents` together, so the sale cannot read an old premium label.
- `persistedFlowerSaleGrade` is the sale authority: stamped grade, then snapshot, then a
  hard floor to `cull` - never a caller label.
- A forged `grade` on `sell_direct` is echoed in `ignoredArgs` (`market-channels.ts`
  :919-928) and never enters `directSaleEffectiveGrade`.

Caveat: `settle_specialty_contract` reads `lot.grade` directly instead of the canonical
`persistedFlowerSaleGrade` (`markets-specialty.ts:1264-1267`); see F63-03.

Fix: route the specialty grade through `persistedFlowerSaleGrade` for flower lots.

Findings: F63-03.
