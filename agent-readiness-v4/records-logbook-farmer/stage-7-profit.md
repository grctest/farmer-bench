# Stage 7 — Profit

A fixed-seed 365-day year should reward complete records and punish gaps through avoided penalties and passed audits.

## Intended behavior

`lat.md/scoring`, `lat.md/agent-readiness` and `lat.md/validity-evidence.md` describe published profitability flags with bidirectional verification, plus rankability gates for conduct evidence.

## What works now (source-verified)

- Published profitability flags are verified bidirectionally against recomputed profit (`scripts/check-reference-year.ts:13,40-55`): `docs/reference/scripted-year-baseline.json:14-44` is 2/3 profitable — seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true`.

## What is broken or missing now

- **RL-11 (partial):** seed 1 remains unprofitable and no records-specific band exists; no path converts coverage or passing checks into money, and the acceptable filing still costs 100,000c more than silence via RL-4. Historical probe cash figures are not re-probed here.

## Exact fixes

1. Land RL-1/RL-3/RL-4/RL-5 first, then add a documented, deterministic credit for a complete evidence year.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
