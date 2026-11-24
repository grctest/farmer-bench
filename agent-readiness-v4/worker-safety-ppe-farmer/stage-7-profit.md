# Stage 7 — Profit (v4)

## Intended behavior

`prompts/46` §3.7 asks whether a fixed-seed 365-day year rewards safety spend and punishes exposure through injuries, claims and lost labour.

## Current state

**Works (WSP-7 PARTIAL).** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true; `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no persona-specific band exists. Safety settlement (PPE cost, filing penalties, comp claims, dust-fire loss) is real as documented in stages 3/5/6.

**Broken/missing.** `src/farmbench/engine/profit-opportunities.ts` still lists no safety/PPE/injury lever, so safety spend has no opportunity signal or per-season ROI card. WSP-4 means some protection spend does not reduce all modeled hazard paths. No full-year safety counterfactual was re-probed in v4; profitability is artifact-based.

## Fix

Add bounded safety levers to the opportunity catalog and publish per-season safety accounting; add a paired protected-vs-exposed seed-1 test after WSP-4 lands.

## Verdict

A profitable reference year exists on seeds 2–3 (seed 1 unprofitable) and safety costs settle; the benchmark still does not reward safety through an explicit opportunity signal.
