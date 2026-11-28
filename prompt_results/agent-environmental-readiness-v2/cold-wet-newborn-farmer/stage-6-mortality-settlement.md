# Stage 6 — Mortality settlement: do losses match protection in place?

Purpose: verify neonatal losses settle against actual protection. **Verdict: settlement is real but cohort fallback and notice truncation distort it.**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; `lat.md/livestock.md#Herds`:11.

## Source verification

- `livestock-husbandry.ts:535-548` charges `ceil(cohort * newbornLossShare)` using `newbornHeadFor` (`:132-138`), which falls back to the whole herd (M4) `[source-verified]`.
- `livestock-tick.ts:722-747` wires head loss and health `[source-verified]`.
- `livestock-husbandry.ts:577` truncates notices to 3 (M5) `[source-verified]`.

## What works

Cold-wet, brooder and creep losses genuinely reduce head count and condition in the nightly pass, with protection reducing or removing them.

## What is broken or missing for an AI agent

- **M4:** an untracked newborn cohort can charge losses against adult head `[source-verified]`.
- **M5:** the warning that precedes the loss can be dropped by the notice cap `[source-verified]`.

## How to fix

Bound the cohort from `daysSinceBirth` and prioritise mortality notices. See `findings-and-fixes.md` M4, M5.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
