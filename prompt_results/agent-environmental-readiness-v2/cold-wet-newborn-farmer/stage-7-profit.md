# Stage 7 — Profit

**Verdict: Neonatal protection is consequential; its signals are unreliable.**

## Design intent

A fixed-seed 365-day year should reward protecting young stock and punish neglect through losses.

## What works

- [source-verified] Cold-wet/brooder/creep assessments change head count and health in the nightly tick, so neglect has a real cost; `manage_livestock` exposes the protective actions.
- [committed-artifact] `runner/lifecycle-drivers-environmental.ts` includes cold-wet/newborn scenarios in the environmental driver matrix.

## What is broken or missing for the agent

- [source-verified] An agent planning from reads sees a 2-day bedding window (H1), a boolean-only risk flag (M6), and no creep exposure for tracked cohorts (H2) — each understates the loss that actually settles.

## How to fix

- Align the reads with `herdDiscipline`, publish the full assessment, and assert a protected-vs-neglected calf/piglet survival delta at seed 1.
