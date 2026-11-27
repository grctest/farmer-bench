# Testing-readiness audit — the guard-collision farmer

## Scope and method

Analysis-only deliverable for `prompts/testing_prompts/47-guard-collision-farmer.md`. Intended seed `1`; **no live model provider was invoked**. No source, test, config, golden artifact or `lat.md/` file was modified.

Grounding: all non-test `lat.md/*.md` docs plus root `README.md`; focus on [[lat.md/runner-internals.md#Guards, limits, and validation]], [[lat.md/runner-internals.md#Failure classification]], [[lat.md/tools.md#Dispatcher sessions]], [[lat.md/error-model.md#Error taxonomy]] and [[lat.md/design-decisions.md#Evidence over claims]].

**Evidence label:** all findings are **source-verified**. **No runtime probe was executed** (filesystem `EIO` during the audit window); the "winning code" claims are read from the explicit precedence table and dispatcher branch order, not from a live collision run. `needs runtime confirmation` marks the probe-dependent assertions.

## Verdict table per guard-collision path

| Path | Verdict | Basis |
|---|---|---|
| Simultaneous guards | **SHORT-CIRCUIT (documented)** | Both paths test guards in a fixed order; they do not aggregate four codes on one call. |
| Path parity | **DIVERGENT (finding)** | Direct path: `UNKNOWN_TOOL → BANKRUPT → reflection → PHASE_NOT_ALLOWED → ROUND_BUDGET`; dispatcher: `ROUND_BUDGET → PAYLOAD → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE → LIMIT_REACHED`. |
| No half-applied mutation | **GUARDED** | Dispatcher returns before handler; batch rollback restores state and transcript. |
| Specific code | **GUARDED** | Named codes for each guard; `classifyFailure`/`requireToolResultCode` keep harness faults distinct. |
| Session recoverability | **GUARDED** | Three-strike lock clears at `lockedUntilPhase: 'next phase'`; terminated runs still allow `reflect` and `get_*`. |

## Summary

The winning code is observably path-dependent: with budget spent + unknown tool + bankrupt + night phase, the dispatcher reports `ROUND_BUDGET_EXHAUSTED` while the direct path reports `UNKNOWN_TOOL`. This is explicitly documented as deferred unification in `invoke-guards.ts:10-18` and [[lat.md/runner-internals.md#Guards, limits, and validation]], but it fails the prompt's parity requirement and is the top finding.

## Document map

- [simultaneous-guards.md](simultaneous-guards.md)
- [path-parity.md](path-parity.md)
- [no-half-apply.md](no-half-apply.md)
- [specific-code.md](specific-code.md)
- [session-recovery.md](session-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md)
