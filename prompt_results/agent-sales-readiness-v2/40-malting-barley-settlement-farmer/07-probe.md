# Stage 7 — Probe

Question: sell an in-spec and an out-of-spec lot under `--seed 1`; compare the cash delta.

## What works

- **source-verified** By construction, an in-spec lot at price P settles at `P + 150` per bushel (specialty) or `round(P + 150)` (elevator), while an out-of-spec lot settles around `P - 40` (feed price minus discount, clamped). The cash delta is therefore ~190 c/bu times paid bushels, independent of the seed.
- **source-verified** The specialty outlet refuses a malting contract with missing spec rather than paying the premium (`MALTING_SPEC_REQUIRED`), so the comparison requires a persisted harvest report.
- **source-verified** The elevator outlet pays the feed price for a `feed` grade, so a `feed` lot always gets the lower price there.

## What is missing

- **source-verified** No runtime probe was executed here; the delta is derived from the formulas.
- **source-verified** The two outlets can disagree for the same lot (stage 4), so a probe should compare outlet × grade, not just grade.

Fix: add a test matrix for (outlet, grade, report-present) and use one shared settlement helper.
