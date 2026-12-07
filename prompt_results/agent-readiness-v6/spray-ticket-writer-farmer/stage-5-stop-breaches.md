# Stage 5 — Stop breaches

Ticket cutoff versus observed field weather before/during execution; whether the agent can stop or rebook safely, or only discover a worked-through breach at completion.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `stopRule` on `spray_field`; `get_spray_stop_status`; `pause_work_order`/`cancel_work_order`/`resume_work_order` (`src/farmbench/tools/registry/scheduler.ts:441`, `:487`, `:1294`) |
| Reachable | Pass | no hidden prerequisite |
| Executed | Pass | `priceSprayStopBreach` at completion (`crop-operations.ts:1175-1184`) |
| Effective | Pass | breach records `spray_drift`, routes drift complaints and debits rebook hours (`spray-ticket-terms.ts:287-339`; `crop-operations.ts:1185-1219`) |
| Observable | Pass | `SPRAY_STOP_BREACH` notice; alert maps to `get_spray_stop_status` |
| Settled | Pass | rebook debit posted once (`stopPenaltyCents`), notice deduped by id |
| Repeatable | Partial | agent cannot be proven to interpose a stop exactly at cutoff; breach is evaluated on completion |

## Per-stage trace

- **Tool / schema:** `stopRule { windKphMax, rainRisk }`; pause/cancel/resume.
- **Registration / availability:** scheduler tools.
- **Handler:** `sprayStopBreach` / `priceSprayStopBreach` (`spray-ticket-terms.ts:262`, `:287`).
- **Engine mutation:** violation, drift complaints, rebook ledger debit, notice.
- **Scheduler / Night caller:** completion settlement in `applySprayWorkOrder`.
- **Persisted state / invariants:** notices, compliance, ledger.
- **Observation / alert:** `SPRAY_STOP_BREACH`.
- **Ledger / NAV:** `SPRAY_STOP_HOURLY_COST_CENTS × SPRAY_STOP_COST_HOURS`.
- **Source symbols:** `[[src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach]]`, `[[src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach]]`.
- **Evidence class:** source-verified.

## Key observations

- The stop comparison is against the same field weather read by `get_spray_stop_status`, so the agent can see the cutoff before it is breached.
- The breach is priced at **completion**; the agent can pause/cancel beforehand, but there is no dedicated "stop at cutoff" action, and no source evidence that pausing prevents the completion-time comparison (it is evaluated on the completion clock). Practical stop discipline is therefore agent-driven and only partially enforced.
- `stopRule` absent means no breach (`sprayStopBreach` returns false), so a blank ticket can never incur a stop penalty (consistent with T-01).

**Stage verdict: Partially functional.**
