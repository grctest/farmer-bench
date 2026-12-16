# Stage 4 - Containment

Verdict: **Fully functional**, with one Low deadline-drift finding.

Goal: `incidentContainmentRate` bounds the loss; an overdue day charges the published amount once.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Night caller | `advanceIncidentsNight` (`src/farmbench/engine/emergency-response.ts:622`) from `src/farmbench/engine/labor-system.ts:531` | source-verified |
| Containment read | `incidentContainmentRate` (`:766`) reports contained/total as 0..100; `incidentContainmentFraction` prices the loss reduction (`lossPerDayCents * (1 - containment*0.75)`) |
| Overdue charge | posted through `incidentLossOnceKey(incident.id, deadlineKey)` + `postOnceKeyedLedgerEntry` (`:680-710`), debit `losses` / credit `cash`, capped at `MAX_UNMITIGATED_LOSSES` 4 (`:166`) | source-verified |
| Idempotence | `hasLedgerOnceKey` heals a dropped marker instead of charging again (`:680-698`) | source-verified |
| Escalation | after a charge status becomes `escalated` (`:713`) | source-verified |
| Alert deadline | `incidentAlerts` publishes `openedDay + deadlineDays` (`:765`), never updated | source-verified |
| Charge clock | `elapsed = now - opened`; but after a loss the next check uses `lastLossAbsoluteDay + deadlineDays` (`:655-658`) and `deadlineIndex = floor((elapsed-1)/deadlineDays)+1` (`:663`) | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - one balanced posting per deadline key.
- Effective: pass - loss scales with containment and compound event factor, capped at four.
- Observable: pass - alerts include status, remaining actions and a deadline.
- Settled/durable: pass - once-key markers and ledger survive replay.
- Repeatable: pass, but the effective charge window slides by `deadlineDays` after each loss while the alert keeps showing the original deadline (F113-04).

Finding: F113-04 (Low).
