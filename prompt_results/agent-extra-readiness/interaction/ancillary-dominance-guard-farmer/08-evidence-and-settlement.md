# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- The season cap at 4,000,000 cents is a hard numeric bound in the only settlement path (ancillary-income.ts:29, finance.ts:3003-3012), so a fixed-seed year cannot exceed it through this tool.
- The persisted `extendedSystems.ancillary` seam makes the running total replay-visible in snapshots (persistence writes canonical state).
- The dominance notice gives an inbox trace when the ceiling is reached (finance.ts:3153-3170).

## What is broken or missing

- No committed artifact proves cap-farming behaviour over a season: the reference year does not exercise repeated ancillary calls to the ceiling, and there is no cap-farming probe in the exploit suite (`src/farmbench/validity/exploits.ts` bots cover round-trip, machine flip and spread, not ancillary caps).
- The season cap is not compared with whole-farm NAV or profit, so "ancillary cannot dominate" is asserted by a fixed dollar number, not by a dominance ratio.

## Fix

- Add an exploit-style probe that maxes ancillary income for a season and asserts the resulting profit share stays below a published bound; expose it through `collectExploitSuiteEvidence` rather than a new manual check.
