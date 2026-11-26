# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict: Partially functional.** Rejection codes are specific and leave state untouched, an ISSUE produces an actionable rework path (replant order, ration correction, recalibration, drift notice, spoilage dock, record re-file), and a failed check cannot mint the credit. There is no dedicated cancel action for a verification (the tool completes synchronously), and repeated ISSUE checks re-apply the priced penalty across rounds. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Single tool; no cancel action advertised (source-verified). |
| Reachable | Pass | All rejection paths return unchanged `state` (source-verified). |
| Executed | Pass | Handler validation and branch dispatch run (source-verified). |
| Effective | Pass | ISSUE triggers specific priced/actionable responses (source-verified). |
| Observable+recoverable | Pass | Codes/notice/data are specific and non-destructive (source-verified). |
| Settled+durable | Partial | ISSUE costs post once per accepted call, not once per work (source-verified). |
| Repeatable+economical | Partial | No stable per-work result to stop re-penalising (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| Unknown prior order rejected non-destructively | source-verified | `src/farmbench/tools/registry/scheduler.ts:529-532` (`UNKNOWN_WORK_ORDER`, `state` unchanged) | Pass |
| Unknown zone rejected | source-verified | `scheduler.ts:534-549` (`ZONE_NOT_FOUND`) | Pass |
| Invalid check kind rejected with valid list | source-verified | `scheduler.ts:562-570` (`VALIDATION_ERROR`) | Pass |
| Bad machine / exhausted / missing operator rejected | source-verified | `scheduler.ts:576-607` (`UNKNOWN_ID`, `MACHINE_OUT_OF_SERVICE`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`) | Pass |
| Missing field rejected | source-verified | `scheduler.ts:660-669` (`UNKNOWN_FIELD`) | Pass |
| ISSUE gives actionable rework path | source-verified | `scheduler.ts:753-900`: replant (`774-795`), drift notice (`796-819`), ration (`820-847`), spoilage (`848-870`), recalibration (`871-899`), missing record (`src/farmbench/tools/registry/scheduler-verification.ts:22-74`) | Pass |
| Failed path cannot mint clean-audit credit | source-verified | `src/farmbench/engine/verification.ts:601-617`, `622-624` | Pass |
| Failed path leaves no charge with no result | source-verified | ISSUE responses always accompanied by notice + record (`scheduler.ts:901-921`) | Pass (source-only) |
| No cancel/rollback action for a verification | source-verified | no cancel branch in `scheduler.ts:520-948`; verify order completed synchronously at `686-695` | Gap |
| Repeated ISSUE check re-posts cost | source-verified | `dispatcher.ts:774-793`, `804-806`; `scheduler.ts:753-900` | Partial |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` (stage 1) with no cancellation action. `verify_ecosystem_credits` returns `REJECTED` with `reasons` for invalid evidence (`advanced-systems.ts:1512-1521`).
- **Registration / availability predicate.** As stage 1.
- **Handler.** `scheduler.ts:520-948`; validation returns early with unchanged state for every bad input; ISSUE and PASS both reach persistence.
- **Engine mutation.** ISSUE branch (`753-900`) mutates ledger, inventory, neighbours or adds replant orders; all responses are bounded (`extraCostCents` 1500/5000, `spoilageDockedCents` 5% per lot, standing −5). Any mutation is accompanied by `downstreamCode` and a notice (`904-917`).
- **Scheduler/Night caller.** Replant follow-up is a `proposed` plant order (`scheduler.ts:774-795`) that must be activated normally; no Night caller for the verification result itself.
- **Persisted state + invariants.** Verification record always appended (`scheduler.ts:921`); work-order effect invariants (`invariants.ts:478-491`, `invariants-foundation.ts:803`). No rollback primitive for an ISSUE response once posted.
- **Observation/alert.** Notice code and reasons (`scheduler.ts:906-916`); result `downstreamCode`, `extraCostCents`, `spoilageDockedCents`, `followUpOrderId`, `replantFeasible` (`922-947`).
- **Ledger/NAV settlement.** Ration correction posts 1,500¢ (`scheduler.ts:823-839`), recalibration 5,000¢ (`874-898`), missing record up to 5,000¢ (`scheduler-verification.ts:30-46`); each resyncs cash via `accountBalanceCents` (`ledger.ts:194`). The credit is not paid on ISSUE (`verification.ts:622-624`).
- **Exact source symbols.** `scheduler.ts#verify_field.invoke` validation blocks (529-669), `#downstream` (753-900), `#notice` (904-917); `scheduler-verification.ts#priceMissingRecord` (22); `verification.ts#cleanAuditCreditCents` (622); `dispatcher.ts#idempotencyKey` (775); `ledger.ts#postLedgerEntry` (132).
- **Evidence class.** All **source-verified**. `lat.md/error-model.md:13-19` is **committed-artifact**. No **runtime-probed** evidence.

## Findings raised

- **FVI-07 (Medium)** — re-checking across rounds re-posts the penalty and re-pays the inspector.
- **FVI-08 (Medium)** — no per-work result identity means an ISSUE is never superseded by a successful rework.
- **FVI-04 (High)** — validation does not reject an incomplete prior order, so the "filed too early" failure mode is not enforced.
