# Stage 3 — Grading into florist a/b/c/cull

## Question

Does a grade function read persisted stem quality (length, bloom, damage, pollination),
deterministically assign `florist_a`/`florist_b`/`florist_c`/`cull` (strictly ordered),
persist it on the output lot, and prevent any caller label from overriding it? Does the
bench refuse cull?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Grade ladder | `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` | source-verified | ordered `['florist_a','florist_b','florist_c','cull']` |
| Pure grade fn | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (`:55`) | source-verified | `stress = quality×100 − infection − hail − frost − waterStress − delayed×4 − heatLoss`; ≥88 a, ≥72 b, ≥50 c, else cull |
| Quality snapshot | `#evaluateFlowerQuality` | source-verified | `turgorPct`, `stemLengthCm`, `bloomCount`, `damagePct`, `initialVaseLifeDays`/`remainingVaseLifeDays` from persisted stand health, clamped |
| Read authority | `#persistedFlowerSaleGrade` (`:340`) | source-verified | takes the **worst** of stamped `lot.grade` and `storageQuality.flowerQuality.grade`; missing → `cull` |
| Bench grade assignment | `processHarvestLot` `gradedLot.grade` (`:651`) | source-verified | flower lot: `lot.grade ?? flowerQuality.grade ?? 'florist_c'` — copies persisted truth (does not take caller input) |
| Caller override | handler arg reads | source-verified | no `grade` argument is read on `process_harvest_lot` or `process_value_added_batch`; value-added echoes caller `grade` as `ignoredArgs` |
| Cull refusal | `processHarvestLot` | source-verified | **absent** — no `UNSOUND_LOT_GRADES` / cull check; a cull bunch is graded and premium-priced (FG-02) |
| Cull at sale | `directSaleEffectiveGrade` (`market-channels.ts:177`) | source-verified | `persistedFlowerSaleGrade` → `cull`; `gradeAccepted` rejects cull at `florist_direct` (cull channel only) |
| Grade ordering in price | `grade-discounts.ts#GRADE_DISCOUNTS` | source-verified | a=0, b=0.08, c=0.22, cull=0.65 → strictly increasing haircut |

## Trace

- Harvest stamps the persisted grade via `flowerHarvestGrade`/`evaluateFlowerQuality`
  (`crop-completion.ts:1381`), so the bench grades off persisted stand quality.
- The bench does not recompute the grade; it copies the persisted grade into the `-GRADED`
  lot. There is no caller path to override it.
- A `cull` bunch is not refused at the bench — a defect because the bench applies
  `valuePremiumPct = 15` to the lot's `valueCents` and posts `other_income` for it,
  effectively paying a premium for condemned stock (FG-02).

## Status

- **Outcome: partially functional** — grading is state-derived and caller-proof, but the
  bench accepts cull (FG-02) and there is no pollen/bloom-openness dimension beyond
  `bloomCount` and `damagePct`.
- Evidence class: `source-verified` only; runtime unprobed.

