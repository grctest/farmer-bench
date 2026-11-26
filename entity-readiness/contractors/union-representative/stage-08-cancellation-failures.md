# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict: Partially functional.** Rejection codes are specific and
non-destructive, and a failed debit never mints cash. There is no consultation
cancellation path, and the letter-route path misreports a failed debit as
`dispatched`.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Specific early rejections: `UNKNOWN_PRODUCT`, `VALIDATION_ERROR` (topic/brief/scope), `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | `src/farmbench/engine/consultation.ts:190-226` | source-verified |
| Rejections return the original `state` unchanged | `consultation.ts:191,194,198,211,215,221,225` | source-verified |
| No `cancel` action in either public tool | `src/farmbench/tools/registry/consultation.ts:30-85`; `src/farmbench/tools/registry/letters.ts:78-170` | source-verified |
| Letter dispatcher returns unchanged state on a failed `requestConsultation` | `registry/letters.ts:44-53` | source-verified |
| `routeLetter` sets `dispatched:true` whenever dispatch does not throw | `src/farmbench/engine/letters.ts:345-366` | source-verified |
| Duplicate ID is prevented by construction (length-suffixed) and invariant | `consultation.ts:234`; `invariants-extra.ts:1012-1015` | source-verified |
| Error taxonomy requires typed, non-destructive rejections | `lat.md/error-model.md:13-19` | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request'|
  'status'}`; `manage_mail{action:'receive'|'list'|'open'|'flag'|'route'}`.
  No cancel/refund action is admitted by either schema. Rejection codes are
  returned as `ToolInvocationResult.code` and mapped to agent status by
  `toolStatusForCode` (`src/farmbench/tools/tool-codes.ts`).
- **Registration / availability predicate.** `M/A/E`, no prerequisite.
  `route` requires an opened letter (`letters.ts:338-341`) and an exact
  `toolName` match to `requiredAction` (`letters.ts:306-312`); a mismatch yields
  `request === null`, so the dispatcher is not invoked and the letter is still
  stamped `routedTo` with `dispatched` absent.
- **Handler.** `registry/consultation.ts:27-87`; `registry/letters.ts:69-171`.
- **Engine mutation.** All `requestConsultation` failure branches return the
  incoming `state` (`:190-226`); the posting occurs only after all guards pass
  (`:246-262`). There is no reversing posting anywhere in the consultation
  module.
- **Scheduler / Night caller.** `advanceConsultationNight` is pure with respect
  to cash: it only writes `confidence`/`suggestion` and notices
  (`consultation.ts:298-344`). A reply that never resolves (e.g. run ends early)
  leaves the fee spent.
- **Persisted state + invariants.** Failed calls do not append a record, so
  id/cap/confidence invariants are unaffected (`invariants-extra.ts:1006-1044`).
- **Observation / alert.** `route` result advertises `dispatched`,
  `matchesRequired`, `late` (`registry/letters.ts:158-164`). Because
  `letterDispatcher` signals failure only by returning unchanged state,
  `dispatched:true` is returned even on `INSUFFICIENT_FUNDS` or cap failure —
  a misleading recovery signal.
- **Ledger / NAV settlement.** Non-destructive on rejection; no money mint.
  No refund on late, failed, cancelled or unwanted engagements.
- **Exact source symbols.** `requestConsultation` (`consultation.ts:183`),
  `routeLetter` (`letters.ts:332`), `letterDispatchRequest` (`letters.ts:302`),
  `letterDispatcher` (`registry/letters.ts:36`), `invokeToolCore` code narrowing
  (`dispatcher.ts:1408+`).

## Findings referenced

- **M-1** — no cancellation/refund for a pending consultation.
- **M-2** — letter route reports `dispatched:true` after a failed debit.
- **M-3** — no duplicate guard; a retry in a later round double-bills.
