# Verification record — solo DIY farmer (current-source re-run)

## Parameters recorded
- **Seed:** 1–3 (published reference only). **Ruleset:** `standard`. **Opening scenario:** scripted crop-and-layer. **Horizon:** 365 days. No no-hire driver run.
- **Dispatcher probe:** none (not authorized). Runtime marked **not re-probed**.

## Evidence classes
- **source-verified** — every finding and verified-working claim re-derived from current `src/`/`lat.md/` this re-run.
- **committed-artifact** — `runner/scripted.ts#runScriptedFarmYears`, `docs/reference/scripted-year-baseline.json`, `README.md` NAVs.
- **runtime-probed** — none. **historical** — prior SOLO ids retained as leads only.

## Re-verification log
- SOLO-01 economics → no no-hire driver/band; still open.
- SOLO-02 owner status → resolved (prior wave, re-confirmed at `wellbeing-system.ts:434,495`).
- SOLO-03 capability map → **NOW FIXED**: `owner-exposure.ts:149` validates every map key against installed tool names and throws on stale entries.
- SOLO-04 stale pause → resolved (prior wave, re-confirmed at `scheduler/index.ts:1900-1929`).
- SOLO-05 crewHint → no `optionalAdvice` flag; `crewHint` still at `observe.ts:2883`; still open.

## Not claimed
No runtime success, no dispatcher path proof, no persona profitability. Owner capacity and phase-clock support are source-proven; settlement success is not.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; changed files `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/observe.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
