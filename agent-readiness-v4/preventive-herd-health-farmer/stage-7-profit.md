# Stage 7 — Profit (v4)

## Intended behavior

`prompts/48` §3.7 asks whether a fixed-seed year rewards prevention and punishes gaps through disease costs and blocked sales.

## Current state

**Works (PHH-12 PARTIAL).** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true; `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no health-specific band exists.

**Broken/missing.** The benchmark is profitable on seeds 2–3 (seed 1 unprofitable), but the health programme still has **no priced payoff**: diagnostic costs are real cash debits while coverage (PHH-5), most results (PHH-2), cold-chain efficacy (PHH-3) and care duties (PHH-11) do not change disease, welfare, milk grade or sale outcomes. No paired prevention-vs-gap seed probe was re-run in v4; profitability is artifact-based.

## Fix

After PHH-2/3/5 land, add a `scripted_herd_health_year` driver publishing per-seed NAV for the five-task programme and a paired clean-vs-neglected counterfactual before claiming a prevention ROI.

## Verdict

A profitable reference year exists on seeds 2–3 (seed 1 unprofitable), but prevention remains a pure cost — the persona's edge is still unpriced.
