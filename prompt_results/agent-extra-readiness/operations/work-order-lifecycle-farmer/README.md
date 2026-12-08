# Work-order-lifecycle farmer

Audit lens: status transitions are legal and terminal orders cannot be rebound.

Fixed evidence setup (audit brief): seed 42, ruleset `realism_v1`, opening scenario "standard
diversified farm", horizon 365 days. No dispatcher probe was run (not authorized); runtime is
**not re-probed** and findings are source-verified.

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged)

### Enhancement pass
Re-verified the three findings against current source: 2 confirmed, 1 corrected (F03-2 now counts four terminal-set copies, not three), 0 invalidated, 1 new (Medium: three tool paths write `status: 'complete'` directly, bypassing `completeWorkOrder`). Counts: 2/1/0/1. The original verdict stands.

The status and operation vocabularies are authoritative, the transition table is closed at terminal states, every status write routes through
`assertTransition`, and `completeWorkOrder` settles idempotently. One agent-reachable fault
remains: `completeWorkOrder` throws a raw `TypeError` when progress is below 100%, which the
tool boundary classifies as a harness fault instead of a clean domain error.

## Technical vs economic result

- Technical: lifecycle vocabulary, legal edges, terminal immutability and single settlement are
  wired. Illegal-transition errors are typed domain errors.
- Economic: not assessed (out of lens).

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Status vocabulary | [stage-2-status-vocabulary.md](stage-2-status-vocabulary.md) | Functional |
| 3 Operation vocabulary | [stage-3-operation-vocabulary.md](stage-3-operation-vocabulary.md) | Functional |
| 4 Legal transitions | [stage-4-legal-transitions.md](stage-4-legal-transitions.md) | Functional |
| 5 Illegal transitions | [stage-5-illegal-transitions.md](stage-5-illegal-transitions.md) | Functional |
| 6 Terminal rebinding | [stage-6-terminal-rebinding.md](stage-6-terminal-rebinding.md) | Functional |
| 7 Completion | [stage-7-completion.md](stage-7-completion.md) | Partial |
| 8 Evidence and settlement | [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Partial |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification:
[verification.md](verification.md).

## Finding summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |
