# Work-order-lifecycle farmer — agent-readiness audit

Lens: status transitions are legal and terminal orders cannot be rebound. Persona: an AI agent
creating and driving work orders on a fixed-seed run through the public tool surface (no live
model provider).

**Verdict: READY-WITH-GAPS.** The transition table is authoritative and terminal states are
non-rebindable, but several neighbouring lifecycle guards throw `TypeError`, which the tool
boundary classifies as `HARNESS_ERROR` instead of a clean domain error, and the terminal-status
set is duplicated in three modules.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Orders expose status and operations per field view. |
| 2 | Status vocabulary | [02-status-vocabulary.md](02-status-vocabulary.md) | Ten statuses; terminal set duplicated outside the owner. |
| 3 | Operation vocabulary | [03-operation-vocabulary.md](03-operation-vocabulary.md) | 25 operations, two reserved with no creator path. |
| 4 | Legal transitions | [04-legal-transitions.md](04-legal-transitions.md) | `ALLOWED` table drives `assertTransition`. |
| 5 | Illegal transitions | [05-illegal-transitions.md](05-illegal-transitions.md) | Mixed `FarmBenchError`/`TypeError` refusals. |
| 6 | Terminal rebinding | [06-terminal-rebinding.md](06-terminal-rebinding.md) | Terminal rows have no outgoing edges; rebinding refused. |
| 7 | Completion | [07-completion.md](07-completion.md) | `completeWorkOrder` is idempotent and releases bindings. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Invariants validate status/operation but no Night test covers guards. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
