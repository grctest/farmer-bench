# Stage 7 — Profit (v4)

## Intended behavior

`prompts/45` §3.7 asks whether a fixed-seed 365-day year rewards preventive spend and punishes deferred repairs through uptime and cost.

## Current state

**Works (MSH-10 PARTIAL).** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true; `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold, and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no shop-specific band exists.

**Broken/missing.** Preventive spend now has a real uptime channel (grounding during jobs, service-hour resets), but no full-season paired "preventive vs deferred" probe was re-run in v4; profitability is artifact-based and the shop mechanics are probe/source-verified. MSH-06 means upkeep deferral remains economically cosmetic in standard; MSH-08 caps shop throughput.

## Fix

Add a paired fixed-seed driver comparing preventive vs deferred repairs once MSH-06/08 land; preserve the bidirectional flag check and report seed 1's unprofitability honestly.

## Verdict

A profitable reference year exists on seeds 2–3 (seed 1 unprofitable) and shop discipline now has real cost/uptime consequences; default-ruleset upkeep visibility remains the economic blind spot.
