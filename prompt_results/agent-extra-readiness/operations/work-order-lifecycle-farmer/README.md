# Work-order-lifecycle farmer — agent-readiness audit (re-run)

**Lens:** status transitions are legal and terminal orders cannot be rebound.
**Persona:** an AI agent running a fixed-seed 365-day season through the public tool surface; no live model provider was invoked.
**Verdict:** **READY-WITH-GAPS.** The transition table is authoritative for legal edges and terminal orders cannot be rebound to a new field or operation, but the published argument vocabulary is inconsistent for activation, the terminal-status set is copied into many modules, illegal transitions report a misleading `LIMIT_REACHED` code, and several documented completion writers bypass the single guarded settlement path.

This is a **source-verified re-run**. No tests, no CI checks, and no fixed-seed dispatcher probe were executed at the operator's instruction; runtime behaviour was **not re-probed**. Every finding therefore cites a file/symbol pair plus a live-caller chain, or a committed artifact, rather than an executed result.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status/operation/progress/gates are visible; no legal-transition readout and terminal orders are filtered from the main observation. |
| 2 | Status vocabulary | [02-status-vocabulary.md](02-status-vocabulary.md) | `WORK_ORDER_STATUSES` (10) is the validated set, but terminal membership is re-declared in 9 files / 11 copies. |
| 3 | Operation vocabulary | [03-operation-vocabulary.md](03-operation-vocabulary.md) | `WORK_ORDER_OPERATIONS` (25) is validated; two reserved storage operations have no creator path. |
| 4 | Legal transitions | [04-legal-transitions.md](04-legal-transitions.md) | `ALLOWED` is the single edge table; activation is reachable but rejects the advertised `workOrderId` alias. |
| 5 | Illegal transitions | [05-illegal-transitions.md](05-illegal-transitions.md) | Reachable illegal pause/cancel is a clean domain error with the wrong code; latent `TypeError` guards would be harness faults. |
| 6 | Terminal rebinding | [06-terminal-rebinding.md](06-terminal-rebinding.md) | No tool rebinds field/operation; terminal rows have no outgoing edges and bindings are released. |
| 7 | Completion | [07-completion.md](07-completion.md) | `completeWorkOrder` is idempotent and settlement is deduped, but several specialist writers set `status:'complete'` directly. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Invariants validate vocabulary at night close; no fixed-seed artifact records a transition sequence (runtime not re-probed). |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the **Resolved / changed since prior audit** comparison.

## Evidence labels

- **source-verified** — read in this checkout (file + symbol + caller chain).
- **committed-artifact** — committed doc/JSON artifact (e.g. `input-schema-fallbacks.json`, reference-year baseline).
- **historical** — the prior report in this folder, treated only as a lead.
- **runtime-probed** — none this run (no dispatcher probe, no tests, per operator instruction).

## Docs read

All non-test `lat.md/*.md` docs and root `README.md`. The lifecycle-relevant contracts live in `lat.md/scheduler.md#Work orders`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/error-model.md`, `lat.md/invariants.md`, and `lat.md/finance-night.md`. Note: the current `lat.md/scheduler.md` documents the operations constant and helper wiring but **does not publish the status list, the transition table, or an explicit terminal-immutability guarantee** — see stage 1 and finding F2/F8.
