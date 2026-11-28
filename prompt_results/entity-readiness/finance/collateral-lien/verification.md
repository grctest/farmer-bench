# Verification — collateral and lien

## Audit posture

- **Date**: 2026-11-28. **Mode**: source-only; no `bun test`, full check chain, live model provider or dispatcher probe (not authorized).
- **Seed / ruleset / opening scenario / horizon**: seed not fixed (no runtime run); ruleset: current source; opening scenario: one instrument opened by a state-derived tool; horizon 365 days, four phases.
- **Evidence labels**: source-verified for all material claims; **runtime-probed: none**. Committed artifacts are dated evidence only.
- **Scope**: the single `collateral and lien` instrument; farms/crops/buyers only where an instrument action depends on them.

## What was verified

- `TOOL_REGISTRY` -> provider-visible/exported schemas -> `availableToolsForState` -> validation/normalization -> `invokeTool` -> handler -> engine mutation -> scheduler/Night -> observation -> ledger/scoring -> invariants, from direct reads of current `src/farmbench/**`.
- Each named helper/constant was searched for a live caller; dead seams are findings. Prior findings were re-checked against current source, never accepted on date.
- `scoreEventResponse` confirmed advisory with no scored effect; not treated as a payout.

## Results

- **Overall verdict**: **Partially functional**.
- **Technical support**: partial-to-mostly — pledge/release, guard at all sale outlets, covenants and NAV live; one Low readout ambiguity and one Low alias-schema gap remain.
- **Economics / repeatability**: not established — no fixed-seed dispatcher run authorized.
- **Open findings**: LIEN-02, LIEN-03, LIEN-04 (3 open).
- **Now-fixed / resolved this re-run**: LIEN-01 RESOLVED (canonical alias schema parity now provided by JSON-driven TOOL_ARG_KEYS_BY_NAME).

## Notes and guardrails

- Severity split: 0 Critical, 0 High, 0 Medium, 3 Low (one informational).
- The prior '16 sale call sites' figure is updated to 18 current calls across 17 files.
- Evidence labels: source-verified only; runtime-probed not used.
- Lat semantic search unavailable; direct reads used.
- No source, test, config, catalog or `lat.md/` file was modified.
