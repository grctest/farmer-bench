# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict: Partially functional** (`LAW-03` Medium — no cancel/refund/failure outcome; `LAW-05` Low — duplicate double-bill).

Rejection codes are specific and non-destructive, no reply failure exists, but cancellation is unimplemented and a late/duplicate engagement cannot be unwound or refunded.

## Public tool / action and exact schema

- `manage_consultation` actions are only `request` and `status`; `default` returns `VALIDATION_ERROR` (`tools/registry/consultation.ts:30-86`). There is **no `cancel` action** in the closed schema (`input-schema-fallbacks.json` entry).

## Registration / availability predicate

Single M/A/E entry; no phase/availability nuance beyond stage 1/4.

## Handler / engine mutation

- `requestConsultation` rejection codes and data:
  - `UNKNOWN_PRODUCT` for unknown specialist (`consultation.ts:190-192`).
  - `VALIDATION_ERROR` for invalid topic (`193-195`) with `data.field/specialistId/topic` (`196-208`), and for short brief (`209-212`).
  - `RECORD_CAP_EXCEEDED` for 24/6 caps (`213-222`).
  - `INSUFFICIENT_FUNDS` for cash below fee (`224-226`).
  - Every rejection returns the **unchanged** `state` — non-destructive.
- No money is minted on rejection; no refund branch exists anywhere in `consultation.ts`. There is no expiry/failed-reply outcome: `advanceConsultationNight` always resolves a due record and never marks it failed/expired (`282-345`).

## Scheduler / Night caller

`finance-system.ts:139` resolves replies; no cancellation pass exists.

## Persisted state and invariants

`assertConsultationState` validates retained records only (`invariants-extra.ts:1006-1044`); there is no cancelled/failed record state to validate.

## Observation / alert

`status` shows pending/ready (`tools/registry/consultation.ts:64-83`); `consultationAlerts` escalates pending replies (`consultation.ts:348-369`). No specific "insufficient cash"/"duplicate id" enabling-tool notice beyond the result code.

## Ledger / NAV settlement

Fee posts only on an accepted `request` (`consultation.ts:246-262`); rejected paths post nothing. Because there is no cancel, once posted the 30,000¢ is irrecoverable even if the reply is never consumed (stage 2).

## Exact source symbols

| Symbol | File:line |
|---|---|
| rejection codes | `src/farmbench/engine/consultation.ts:190-226` |
| `request`/`status`/default switch | `src/farmbench/tools/registry/consultation.ts:30-86` |
| no cancel/refund (file scope) | `src/farmbench/engine/consultation.ts:1-369` |
| `idempotencyKey` | `src/farmbench/runner/dispatcher.ts:775-793` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | No cancel action advertised | Fail | source-verified |
| Reachable | Reject fail closed pre-posting | Pass | source-verified |
| Executed | Codes specific, state unchanged | Pass | source-verified |
| Effective | Cancellation/recoverability | Fail | source-verified |
| Observable | Rejection codes specific | Pass | source-verified |
| Settled | No phantom debit on rejection; no refund path | Pass / Fail | source-verified |
| Repeatable | Guard paths safe | Pass | source-verified |

## Regression scenarios

- **Positive (fix):** a `cancel` action on a pending lawyer request removes/flags it and either refunds 30,000¢ via a balanced reversing posting or records a defined non-refund outcome; a second cancel returns a specific `ALREADY_CANCELLED` code.
- **Negative (current):** requesting with cash 29,999 returns `INSUFFICIENT_FUNDS` with cash and request count unchanged; a request issued and then "cancelled" via any unknown action returns `VALIDATION_ERROR` and leaves the 30,000¢ debit and the pending record intact.

Runtime: **not re-probed**. See `LAW-03`, `LAW-05` in `findings-and-fixes.md`.
