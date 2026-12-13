# Stage 7 - Profit: does good storage pay?

Verdict: **NOT DEMONSTRATED**. No fixed-seed 365-day run was executed
("runtime not re-probed"); this is source-derived economics.

## What the source implies

- Warm/humid storage lowers the grade multiplier (A 1.0, B 0.9, C 0.72,
  processing 0.4 in `apiary-quality.ts` 164-169, 379-384), and the grade enters
  the sale price through `effectiveGradeForLot`/`gradeMultiplier`
  (`drying.ts` 1383-1400; `market-sale-paths.ts` 740-744). So protecting grade
  has a real price consequence.
- Cool storage below 10 C for more than 90 days crystallizes honey and caps
  grade (`apiary-quality.ts` 285, 367), so "colder is better" is false past
  that window - a genuine trade-off the agent must manage.
- Residue holds block all honey cash until cleared (`food-safety.ts`
  1008-1024), so treatment timing has a direct opportunity cost.
- Extraction capacity can bind before storage quality does
  (`apiary-quality.ts` 913-945).

## Why it is not demonstrated

- No deterministic apiary-focused 365-day driver was run; the published
  reference year is a scripted crop-and-layer run (`README.md` 3-5).
- The storage tool's caller authority (F35-01) means an agent can "win" storage
  by declaring ideal conditions rather than by managing them, so a measured
  profit would not prove the storage mechanic is well calibrated.
- The year-long `storageDays` ratchet (F35-03) makes late-season storage
  progressively punitive independent of current management.

Verdict: the price consequences are live, but a reward for good storage
management is **not proven**. Runtime behavior: not re-probed.
