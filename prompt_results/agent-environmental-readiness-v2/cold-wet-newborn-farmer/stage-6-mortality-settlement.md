# Stage 6 — Mortality settlement

**Verdict: Losses settle, but the cohort can be the whole herd.**

## Design intent

Neonatal losses should reflect protection actually in place, per `lat.md/nutrient-herd-detail.md#Reserves and mortality`.

## What works

- [source-verified] `livestock-tick.ts:722-747` applies cold-wet, brooder and creep assessments to `headLost`, health and condition; `bodyConditionScore` (`livestock-depth.ts`) diverges for protected vs unprotected cohorts through `livestock-tick-helpers.ts`.

## What is broken or missing for the agent

- [source-verified] `newbornHeadFor` (`livestock-husbandry.ts:132-138`) falls back to `herd.head` when `newbornHead` is absent; cold-wet loss then charges `min(cohort, ceil(cohort * newbornLossShare))` at `:543-548`, so an untracked "newborn" herd can lose mature animals (M4).
- [source-verified] The warning that explains the loss can be truncated (M5).

## How to fix

- When `newborn === true` but `newbornHead` is absent, derive a bounded cohort from `daysSinceBirth` or refuse the loss with a "record newborn head" enabling tool.

## Renewal (current source)

Stage is functional but over-broad: the tick applies cold-wet/brooder/creep to `headLost`/health (`livestock-tick.ts:722-747`) and body condition diverges, but `newbornHeadFor` falls back to `herd.head` (`livestock-husbandry.ts:132-138`), so untracked herds can lose mature animals (F3).
