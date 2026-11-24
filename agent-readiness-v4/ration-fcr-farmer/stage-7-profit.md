# Stage 7 — Profit (v4)

## Intended behavior

`prompts/49` §3.7 asks whether a fixed-seed year rewards efficient rations and punishes waste and switches through gain and mortality.

## Current state

**Works (RF-1 PARTIAL).** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true; `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no ration-specific band exists.

**Broken/missing.** The year is profitable on seeds 2–3 (seed 1 unprofitable), but nutrition is not separately rewarded: RF-2 means completeness can be asserted, RF-5 means the agent cannot see cover/hazard in the daily brief, RF-6 means purchases start with zero reserves, and RF-8 means no `gainPerKgFeed` metric enters NAV. No ration-specific managed-season counterfactual was re-probed in v4; profitability is artifact-based and the wiring gaps are source-/probe-verified.

## Fix

After RF-2/5/6 land, add a managed feed-efficiency driver publishing per-seed NAV and a paired efficient-vs-wasteful counterfactual before claiming an FCR payoff.

## Verdict

A profitable reference year exists on seeds 2–3 (seed 1 unprofitable), but feed efficiency is still production math without an economic scoreboard.
