# Stage 7 — Cancellation, penalties and failure modes

**Verdict: partially functional.** All documented rejection paths return specific codes with no charge and no harness fault. There is no penalty or cancellation mechanic, and the conflict-driven `seek_second_opinion` outcome has no reachable second-opinion action for the `nutrition` topic.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Out-of-scope topic → `VALIDATION_ERROR`, no charge | `src/farmbench/engine/consultation.ts:193-208` (returns `state` unchanged) | source-verified | Observable+recoverable | Pass |
| Exhausted budget → `RECORD_CAP_EXCEEDED`, no charge | `consultation.ts:214-222` | source-verified | Observable+recoverable | Pass |
| Short brief → `VALIDATION_ERROR`, no charge | `consultation.ts:209-212` | source-verified | Observable+recoverable | Pass |
| Zero/insufficient cash → `INSUFFICIENT_FUNDS`, no charge | `consultation.ts:224-226` | source-verified | Observable+recoverable | Pass |
| No nutritionist path mints cash or crashes harness | All failure arms return `{ ok:false, state, code }` (`consultation.ts:190-226`); no throw in request path; `uniform` is total (`core/rng.ts:97-105`) | source-verified | Executed | Pass |
| Low confidence or conflict yields `seek_second_opinion` | `consultation.ts:319-322` | source-verified | Effective | Pass |
| Failed/cancelled consult recoverable with no early reply | No cancel action exists; unresolved records remain pending (`consultation.ts:354-367`) and cap slots are not freed | source-verified | Observable+recoverable | Partial / Fail for cancellation |
| Second-opinion path exists for `nutrition` | `SPECIALIST_TOPICS` maps `nutrition` only to `nutritionist` (`consultation.ts:99-108`); no `seek_second_opinion` consumer except crop (`tools/registry/field-work-resistance.ts:140-153`) | source-verified | Observable+recoverable | Fail (NUT-002) |

## Full trace

- **Public tool / action + exact schema.** Only `action:'request'` and `action:'status'`; `default` returns `VALIDATION_ERROR` with the offending `action` (`tools/registry/consultation.ts:84-86`). No `cancel` action is registered.
- **Registration / availability predicate.** One M/A/E entry (`tools/registry.ts:130`; `tools/registry/consultation.ts:17-24`). Rejections return the original `state` unchanged, so dispatcher validation/idempotency and cash are untouched.
- **Handler.** `requestConsultation` failure arms (`consultation.ts:190-226`) → result code returned to dispatcher (`tools/registry/consultation.ts:58-62`); `toolStatusForCode` maps them to `rejected` (`tools/registry-types.ts:334-352`; `VALIDATION_ERROR` included).
- **Engine mutation.** None on rejection. On success, one posting (`:246-262`); on Night, notice only (`:333-343`). No rollback is needed because handler failures are pre-mutation.
- **Scheduler / Night caller.** Unresolved requests are revisited every Night until arrival (`consultation.ts:293-297`); finance Night pass at `finance-system.ts:139`.
- **Persisted state + invariants.** `assertConsultationState` keeps caps/ids/vocab valid across ticks (`invariants-extra.ts:1006-1044`). Pending records occupy cap slots permanently (no removal function; `consultationsFor` returns the array, `withConsultations` only appends/replaces — `consultation.ts:165-180`).
- **Observation / alert.** Pending alerts give `Consult requested/reply pending from <specialist>` (`consultation.ts:363-366`) but no rejection history; rejection codes are in the tool envelope only.
- **Ledger / NAV settlement.** No charge on any failure arm (`consultation.ts:190-226`); no penalty/fee refund path exists because nothing is charged on failure.
- **Exact source symbols / evidence class.** Source-verified. "Conflict should be second opinion, not a product recommendation" is prompt intent and is honored at the suggestion level (`consultation.ts:319-322`).
- **Runtime status.** Not re-probed.

## Gaps

- NUT-002 (Critical): `seek_second_opinion` is the only reachable suggestion for the nutritionist, and no `nutrition`-qualified second specialist exists.
- NUT-006 (Medium): late-horizon booking charges but cannot resolve in-run; no cancellation/refund path.
