# Stage 2 — Deadstock clock

**Question.** Does `deadStockDeadlineHours` produce a live, enforceable deadline? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `deadStockDeadlineHours` (`src/farmbench/engine/waste-system.ts:239-249`) returns `MIN + span*severity` in the 24-72 h window, throwing on out-of-range severity (`:240-246`).
- `[SV]` Live callers: `src/farmbench/engine/observe-views.ts:894` (agent-facing deadline), `src/farmbench/engine/livestock-husbandry.ts:1415` (`DISPOSAL_COMPOUND_DEADLINE_DAYS`), `:1448` (`staleDisposalClock`), plus public re-exports (`src/farmbench/public/engine.ts:443-444`).
- `[SV]` `deadStockCompliance` (`waste-system.ts:252-260`) is called at `livestock-husbandry.ts:1380` and `:1449`, driving `DISPOSAL_LATE` vs `DISPOSAL_OK` and stale-disposal detection. These are state-changing paths (stage 3), so the clock is not advisory.

No defect.
