# Stage 1 — Orientation

**Question.** Does `buildObservation` surface deadstock, disposal deadlines and live culls distinctly? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/engine/observe-views.ts:874-905` builds `slices.disposal` from death movements paired with `dispose` care tasks; each row reports `herdId`, `deathDay`, `deadlineHours: deadStockDeadlineHours(severity)` (`:886-894`), `disposed`, `daysSinceDeath` and `enablingTool: 'manage_livestock'`.
- `[SV]` `slices.culls` is a separate view (`:849-872`) for live herds with non-prime cull class. No dead animal appears there because culling reads live herd attributes (`cullClassForHerd`, `livestock-cohorts.ts:1383`).
- `[SV]` `lat.md/environmental-systems.md#Waste handling` frames disposal as a timed duty; observation surfaces both the clock and the enabling action.

No defect.
