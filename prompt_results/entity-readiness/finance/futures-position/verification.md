# Verification — futures position

## Audit posture

- **Date**: 2026-11-28. **Mode**: source-only; no `bun test`, full check chain, live model provider or dispatcher probe (not authorized).
- **Seed / ruleset / opening scenario / horizon**: seed not fixed (no runtime run); ruleset: current source; opening scenario: one instrument opened by a state-derived tool; horizon 365 days, four phases.
- **Evidence labels**: source-verified for all material claims; **runtime-probed: none**. Committed artifacts are dated evidence only.
- **Scope**: the single `futures position` instrument; farms/crops/buyers only where an instrument action depends on them.

## What was verified

- `TOOL_REGISTRY` -> provider-visible/exported schemas -> `availableToolsForState` -> validation/normalization -> `invokeTool` -> handler -> engine mutation -> scheduler/Night -> observation -> ledger/scoring -> invariants, from direct reads of current `src/farmbench/**`.
- Each named helper/constant was searched for a live caller; dead seams are findings. Prior findings were re-checked against current source, never accepted on date.
- `scoreEventResponse` confirmed advisory with no scored effect; not treated as a payout.

## Results

- **Overall verdict**: **Partially functional**.
- **Technical support**: partial — opening, settlement, liquidation, covenants, standing, ledger and NAV are live; two disclosure gaps remain.
- **Economics / repeatability**: not established — no fixed-seed dispatcher run authorized.
- **Open findings**: FUT-01..FUT-03 (3 open).
- **Now-fixed / resolved this re-run**: none — all three prior findings re-verified as still present.

## Notes and guardrails

- Severity split: 0 Critical, 0 High, 2 Medium, 1 Low (informational).
- Evidence labels: source-verified only; committed-artifact and runtime-probed not used.
- Lat semantic search unavailable; grounding used direct reads and `lat locate`.
- No source, test, config or `lat.md/` file was modified.
