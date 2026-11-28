# Verification — forward marketing contract

## Audit posture

- **Date**: 2026-11-28. **Mode**: source-only; no `bun test`, full check chain, live model provider or dispatcher probe (not authorized).
- **Seed / ruleset / opening scenario / horizon**: seed not fixed (no runtime run); ruleset: current source; opening scenario: one instrument opened by a state-derived tool; horizon 365 days, four phases.
- **Evidence labels**: source-verified for all material claims; **runtime-probed: none**. Committed artifacts are dated evidence only.
- **Scope**: the single `forward contract` instrument; farms/crops/buyers only where an instrument action depends on them.

## What was verified

- `TOOL_REGISTRY` -> provider-visible/exported schemas -> `availableToolsForState` -> validation/normalization -> `invokeTool` -> handler -> engine mutation -> scheduler/Night -> observation -> ledger/scoring -> invariants, from direct reads of current `src/farmbench/**`.
- Each named helper/constant was searched for a live caller; dead seams are findings. Prior findings were re-checked against current source, never accepted on date.
- `scoreEventResponse` confirmed advisory with no scored effect; not treated as a payout.

## Results

- **Overall verdict**: **Partially functional**.
- **Technical support**: partial — signing, settlement, penalties, standing, covenants and ledger live; three disclosure gaps remain.
- **Economics / repeatability**: not established — no fixed-seed dispatcher run authorized.
- **Open findings**: FWD-01..FWD-04 (4 open).
- **Now-fixed / resolved this re-run**: none — all four prior findings re-verified as still present.

## Notes and guardrails

- Severity split: 0 Critical, 0 High, 3 Medium, 1 Low (informational).
- Evidence labels: source-verified only; runtime-probed not used.
- Lat semantic search unavailable; direct reads used.
- No source, test, config or `lat.md/` file was modified.
