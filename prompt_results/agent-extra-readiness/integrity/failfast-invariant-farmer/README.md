# Fail-fast invariant farmer — audit deliverables

**Lens:** every mutation boundary funnels through the fail-fast invariant hub.

**Overall verdict:** **IMPROVED, NOT COMPLETE** — the tool-commit hub gap is fixed and runtime-probed; the documented canonical-envelope boundary remains callerless and `endPhase` validation is still conditional.

This folder is a current-source re-audit. Every claim below was re-verified against `src/` and `lat.md`; gaps resolved by recent source changes are listed as **now-fixed** rather than reported as open findings.

## Stage index

| Stage | Document |
|---|---|
| 1 | [Orientation](01-orientation.md) |
| 2 | [Tool commit boundary](02-tool-commit-boundary.md) |
| 3 | [Night tick boundary](03-night-tick-boundary.md) |
| 4 | [Canonical envelope](04-canonical-envelope.md) |
| 5 | [Persisted read boundary](05-persisted-read-boundary.md) |
| 6 | [Delegated validators](06-delegated-validators.md) |
| 7 | [Fail-fast enforcement](07-fail-fast-enforcement.md) |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) |
| — | [README.md](README.md) |
| — | [findings-and-fixes.md](findings-and-fixes.md) |

## Findings at a glance

| ID | Sev | One-line |
|---|---|---|
| F1 | High | `state/canonical.ts` envelope helpers have no live callers |
| F2 | Medium | `endPhase` validation conditional on phase/flags |
| F3 | Low | Hub check skipped when state identity is unchanged |

## Now-fixed (were open in the prior audit)

- **Stale F1 (tool commits bypass hub) — fixed:** `dispatcher.ts:1511-1527` now calls `assertStateInvariants(nextState)` before commit and returns typed `INVARIANT_VIOLATION`. Runtime-probed: corrupted cash = ledger+1 → `soil_test` rejected with `VALIDATION_ERROR / INVARIANT_VIOLATION`.
- **Stale orientation concern — pass:** `buildObservation` (`engine/observe.ts:2280`) and input-schema fallbacks (`tools/input-schema-fallbacks.ts`) remain live.

## Evidence convention

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.
