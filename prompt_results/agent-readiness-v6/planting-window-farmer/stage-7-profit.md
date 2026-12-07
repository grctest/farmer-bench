# Stage 7 — Profit

Whether the 365-day year rewards on-time planting and punishes late planting through yield, replant cost and coverage rather than caller labels.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | n/a | no dedicated profit tool; `get_profit_levers` is an estimate read |
| Reachable | n/a | — |
| Executed | n/a | — |
| Effective | source-verified | yield factor + `FINAL_PLANTING_VOID_FACTOR` + replant cost are real engine inputs (`crop-completion.ts:826-844`) |
| Observable/recoverable | pass | warnings and replant economics disclosed |
| Settled/durable | pass | NAV/scoring via `computeNav`/`scoreFarmRun` |
| Repeatable/economical | **not verifiable** | no fixed-seed 365-day run permitted |

## Trace

- Technical support: the mechanisms that should reward timing are wired (planting fitness, coverage void, replant cost).
- Economic viability: a source-only audit cannot prove that seed-42 planting is profitable. `get_profit_levers` is explicitly an estimate (`profit-levers.ts`), not settlement.
- Source symbols: `calibratedPlantingYieldFactor` `timing-curves.ts:433`; `FINAL_PLANTING_VOID_FACTOR` `:1032`; `computeNav`/`scoreFarmRun` `engine/scoring.ts`.
- Evidence class: source-verified for mechanism; economic result not verifiable.

Verdict: **Not verifiable** (economic); technical mechanism fully functional.
