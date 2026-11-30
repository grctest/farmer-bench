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

## Renewal (current source)

Stage is consequential but the preparation signal is unreliable: neonate assessments settle real head losses and creep zones now cover tracked cohorts, yet the bedding-window contradiction (F1), boolean-only risk (F4) and poultry-only brooders (F2) still understate losses in the agent-facing reads.
