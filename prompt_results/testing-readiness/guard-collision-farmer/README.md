# Guard-collision farmer — audit index

Control-flow audit comparing the direct engine/dispatcher paths when several
guards trip on one call: round budget, unknown tool, bankruptcy and phase lock.
Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime is **not re-probed**.

## Overall verdict

**Partially functional.** Guard enforcement, path parity, mutation integrity
and state invariants are implemented and shared through `invokeToolCore`. The
documented guard *precedence* does not match the code, and the test premise of
"all four guards firing on the same call" is not the implemented model
(first-match short-circuit).

## Technical vs economic result

- **Technical:** source-verified. Single shared guard core
  (`src/farmbench/runner/dispatcher.ts#invokeToolCore`), direct path delegates
  (`src/farmbench/runner/scripted.ts#invokeDirectTool`), invariants asserted
  after commit (`dispatcher.ts:1520`, `tick.ts:117`, `facade.ts:218,278,337`).
- **Economic:** not applicable; this is a control-flow test. No NAV claim.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Guard precedence | [stage-guard-precedence.md](stage-guard-precedence.md) | Partially functional (F47-1, F47-2) |
| Path parity (direct vs dispatcher) | [stage-path-parity.md](stage-path-parity.md) | Fully functional |
| No half-applied mutation | [stage-mutation-integrity.md](stage-mutation-integrity.md) | Fully functional |
| Session recoverability | [stage-recoverability.md](stage-recoverability.md) | Fully functional (source) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High,
1 Medium, 2 Low.

## Evidence

See [verification.md](verification.md).
