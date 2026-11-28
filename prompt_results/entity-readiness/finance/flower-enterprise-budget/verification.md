# Verification — flower enterprise budget

## Audit posture

- **Date**: 2026-11-28. **Mode**: source-only; no `bun test`, full check chain, live model provider or dispatcher probe (not authorized).
- **Seed / ruleset / opening scenario / horizon**: seed not fixed (no runtime run); ruleset: current source; opening scenario: four graded cuts of cut_flowers and sunflower_flowers with a cooler/grading line and florist buyer; horizon 365 days.
- **Evidence labels**: source-verified for all material claims; **runtime-probed: none**. Committed artifacts are dated evidence only.
- **Scope**: the flower enterprise's bottom line only — flower crops and grades, seed/plug and fertility, a cutter and per-cut crew, a cooler, a grading/packing line, demand channels, a ledger and NAV.

## What was verified

- `TOOL_REGISTRY` -> provider schemas -> availability -> `invokeTool` -> handler -> engine mutation -> scheduler/Night -> observation -> ledger/NAV -> invariants, from direct reads of current `src/farmbench/**`.
- The prompt's "no enterprise" premise was checked first and found stale; the genuinely missing seams are recorded as FBE-02..FBE-05.
- `observe.ts` was re-read after the recent 113-line change: its additions cover capabilities, farm plan, lineage, trafficability stamps and copper risk — **none** add flower margin fields.

## Results

- **Overall verdict**: **Partially functional** — mechanics exist, but the bottom-line budget is not integrated, observable or NAV-bearing.
- **Technical support**: partial: bunch grading/settlement, caller-proof prices, liens, generic cost posting, ledger and NAV are live; per-cut aggregation, observation and cooler NAV are absent.
- **Economics / repeatability**: not established — no fixed-seed dispatcher run; the 78,000,000¢/ac and 48,600,000¢/ac figures are catalog paper, not realised margin.
- **Open findings**: FBE-01..FBE-05 (5 open).
- **Now-fixed / resolved this re-run**: none — all five prior findings re-verified as still present.

## Notes and guardrails

- Severity split: 0 Critical, 3 High, 2 Medium, 0 Low.
- Do not infer enterprise profitability from scripted bunch/ac gross or one seed.
- Livestock, bees, orchard, greenhouse, grain, tax and home-life systems excluded except where the flower margin depends on them.
- Evidence labels: source-verified only; runtime-probed not used. Lat semantic search unavailable; direct reads used.
- No source, test, config, catalog or `lat.md/` file was modified.
