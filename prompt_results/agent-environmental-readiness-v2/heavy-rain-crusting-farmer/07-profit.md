# Stage 7 — Profit

Does a fixed-seed 365-day year reward avoiding or replanting crusting, or is emergence loss cosmetic for the score?

## What works

- The seasonal engine settles crust loss into stand and yield (see stages 3 and 6), so a real player who ignores crusting should harvest less.
- Replant is a genuine cash choice (seed + fuel + labour) with a real recovered stand (stage 5).

## What is broken or missing for an AI agent

- **The persona's profit lens is not a crusting lens.** In `COUNTERFACTUAL_SPECS`, `heavy-rain-crusting-farmer` is a `fieldLens` that patches `compaction` and soil N (`{ compaction: 0, ...FERTILE }` vs `{ compaction: 0.9, ...DEPLETED }`) with arms `['replanted', 'crusted']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-781`). It measures soil fertility, not crusting or replanting, so the persona's NAV delta is not attributable to the crust edge. (High, F-1.)
- The only lens that names rain-crusting, `paired-rain-crusting-farmer`, patches `field.rainMmLast48h + replant cropStand yield` (`:1833-1841`), and the rain half is inert (F-2). Its yield half is a caller-authored cropStand patch, not a simulated replant.
- The published reference year is unprofitable on seeds 1–3 (`README.md`), so "turning a profit" is not demonstrated for any persona, crusting included.

## Verdict

The crust/replant mechanics are live, but the **scored counterfactual does not isolate the crust edge**. A fixed-seed year cannot currently answer whether careful crust management pays, because the persona lens swaps fertility and compaction instead.
