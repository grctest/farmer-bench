# Work-order lifecycle — audit

Lens: work-order status transitions are legal and terminal orders cannot be rebound; refusals must be domain errors, not harness faults.

**Verdict: PARTIAL — the `ALLOWED` table makes terminal orders immutable and completion settles once, but `pause_work_order`/`cancel_work_order` let a `TypeError` escape as `HARNESS_ERROR` instead of a clean domain rejection.** Re-verified against current `src/` this run with a bun probe; stale scope note resolved.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Status vocabulary | [02-status-vocabulary.md](02-status-vocabulary.md) | PASS (source-verified) |
| 3. Operation vocabulary | [03-operation-vocabulary.md](03-operation-vocabulary.md) | PARTIAL (source-verified) |
| 4. Legal transitions | [04-legal-transitions.md](04-legal-transitions.md) | PASS (source-verified) |
| 5. Illegal transitions | [05-illegal-transitions.md](05-illegal-transitions.md) | FAIL (source-verified + runtime-probed) |
| 6. Terminal rebinding | [06-terminal-rebinding.md](06-terminal-rebinding.md) | PARTIAL (source-verified) |
| 7. Completion | [07-completion.md](07-completion.md) | PASS (source-verified) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | PARTIAL (runtime-probed) |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact symbol fixes.

## Now-fixed / stale claims resolved this run

- **WO-04 scope note resolved:** bun is available at `/workspace/.bun/bin/bun` (v1.4.5); the terminal-order `TypeError → HARNESS_ERROR` classification was reproduced directly, so the finding is now runtime-probed rather than inferred.

## Design docs read

`README.md`; `lat.md/scheduler.md#Work orders` / `#Coverage and zones` / `#Scheduling loop` / `#Capacity` / `#Carry-over and resume`; `lat.md/tool-domains.md#Work-order tools` / `#Result codes`; `lat.md/tools.md#Dispatcher sessions` / `#Observations`; `lat.md/runner-internals.md#Guards, limits, and validation` / `#Failure classification`; `lat.md/error-model.md`; `lat.md/simulation.md#Phase clock` / `#Tick ordering` / `#Sleep and multi-day advance`; `lat.md/finance.md#Night settlement`; `lat.md/core-primitives.md#Calendar`; `lat.md/architecture.md#Rulesets and comparability`; `lat.md/spatial-internals.md#Cell addressing and hashing`; plus remaining non-test `lat.md/*.md` docs.

## Evidence convention

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5 direct calls to `pauseWorkOrder`/`cancelWorkOrder` and `classifyToolError`; no live model provider invoked.
- **committed-artifact** — probe output in stage 8.
