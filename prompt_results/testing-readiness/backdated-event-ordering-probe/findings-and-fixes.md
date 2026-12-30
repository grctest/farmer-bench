# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/testing_prompts/58-backdated-event-ordering-probe.md`.

Method: fixed-seed (`seed 1`) runtime probe plus static source verification. All five prompt checks pass; the findings below are read-side and response-integrity gaps that a backdated-filing agent can hit.

## F1 — High — `get_disaster_aid_status` rejects `kind` at the dispatcher boundary

**Observed.** Through `createSession` + `invokeTool`, `get_disaster_aid_status { kind: 'feed' }` and `{ kind: 'grazing' }` return `VALIDATION_ERROR` with `issues: [{ path: '', message: 'must NOT have additional properties' }]`. With no args it returns `OK` and defaults to `feed`. The grazing status readout is therefore unreachable from the tool surface.

**Cause.** `src/farmbench/tools/registry/quotes.ts` (`getDisasterAidStatus`, line 953) declares no `inputSchema`, so the registry derives a closed fallback schema (`src/farmbench/tools/registry.ts#fallbackInputSchema`, line 449: `additionalProperties: false`). `kind` is not in `READ_ARG_ALLOWLIST` (`src/farmbench/tools/registry.ts`, line 305) and not mentioned in the tool description, so `readToolArgKeys` (line 352) drops it while `invoke` still reads `input['kind']`.

**Fix.** On the `getDisasterAidStatus` entry in `src/farmbench/tools/registry/quotes.ts`, declare an explicit schema, e.g.
`inputSchema: { type: 'object', additionalProperties: false, properties: { kind: { type: 'string', enum: ['feed', 'grazing'] } } }`.
(Alternatively add `kind` to `READ_ARG_ALLOWLIST` and to the tool description; the explicit schema is narrower and keeps the enum.)

## F2 — Medium — Status readout goes dark while the claim is still payable

**Observed.** Same state, day 103: `disasterAidStatus(state,'feed').events` has one row (`drought`, `lossDay 103`, `claimed: true`, `daysToNoticeDeadline: 30`). Day 120 (event `expiresAtTick 424` passed at day 106): `events: []` — yet `claim_disaster_aid` still pays at day 120 for `lossDay 103` (see `01-event-time-evaluation.md`). The read-only `get_disaster_aid_status` (which every `UNLINKED_EVENT`/`MISSING_DOCUMENT` response names as the enabling tool) stops disclosing the filed loss the day after the event expires, even though the 30-day notice window still has time.

**Cause.** `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` (line 297) filters on `disasterEventActiveOnDay(state, event.eventId, state.clock.day)` (line 316) instead of the filing's persisted `lossDay` (the same day `evaluateDisasterAid` uses at line 404).

**Fix.** In `disasterAidStatus`, read the filing first and, when one exists, test `disasterEventActiveOnDay(state, event.eventId, filing.lossDay)`; only fall back to `state.clock.day` when there is no filing. This keeps the readout aligned with the settlement check in `evaluateDisasterAid`.

## F3 — Medium — `file_disaster_aid_documents` echoes the caller's loss day when `recordAidFiling` refused the change

**Observed.** After a filing at `lossDay 103`, a re-filing with `lossDay 105` (inside the event window, would shrink `filedDay - lossDay`) returns `code: 'OK'` with `data.lossDay: 105`, while the persisted `aidFilingFor(...).lossDay` stays `103` and the state hash is unchanged. The response describes a filing that was not written.

**Cause.** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (line 2304) always returns `OK` and echoes the caller's `lossDay`; `recordAidFiling` (`src/farmbench/engine/disaster-aid.ts`, line 116) returns the input state unchanged on the "gap shrank" branch (line 139) without a signal the caller can observe.

**Fix.** Return the persisted filing from `recordAidFiling` (or compare `next === state`) and have the tool return `{ code: 'ALREADY_FILED' | 'FILING_UNCHANGED', data: { persistedLossDay, requestedLossDay } }` when the write was refused, so the payload never echoes an unpersisted value.

## F4 — Low/Medium — a paid filing's persisted `lossDay` can still be rewritten (backdated) afterwards

**Observed.** After a claim paid on `lossDay 103`, `file_disaster_aid_documents { lossDay: 101 }` is accepted: the persisted `aidFilingFor(...).lossDay` becomes `101` (state hash changes). No second payment follows (the dedupe key and shared recovery cap already block it), so this is evidence mutation, not a payout exploit — but the recorded loss day used to price the claim is no longer the loss day on record.

**Cause.** `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (line 116) accepts any re-filing whose `filedDay - lossDay` gap is at least the prior gap, regardless of whether `programsState.applications` already contains `disaster_aid:<eventId>:<yearIndex>`.

**Fix.** In `recordAidFiling`, when the claim/dedupe key for `(eventId, yearIndex)` is already present in `programsState.applications`, return the existing filing unchanged (immutable effective day after payment) instead of rewriting it.

## F5 — Low — a partial feed claim reports `INVALID_LOSS` instead of a clean rejection

**Observed.** With a 10-acre filing, `claim_disaster_aid { kind: 'feed', acres: 5 }` returns `VALIDATION_ERROR` with `data.code: 'INVALID_LOSS'`; the claim tool silently clamps `verifiedAcres = min(acres, filing.acres)` and then `evaluateDisasterAid` rejects `input.acres !== filing.acres`. The agent cannot file a partial claim, and the result is a validation error rather than a domain code.

**Cause.** `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` (line 142) and `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (`INVALID_LOSS` branch, line 486).

**Fix.** Either reject partial-acres claims explicitly at the tool with `{ code: 'INVALID_ACRES', data: { filedAcres, requestedAcres } }`, or allow partial claims by treating `input.acres` as `<= filing.acres` in `evaluateDisasterAid`.

## F6 — Low — dedupe key omits the field, though the prompt/contract names "event, field and year"

**Observed.** `disasterAidDedupeKey(eventId, yearIndex)` → `disaster_aid:<eventId>:<yearIndex>`; `claim_disaster_aid` accepts a `fieldId` argument and echoes it, but the dedupe key (and the recovery key) are farm-scoped (`disasterRecoveryKey` also renders `farm`). A second claim for a different field on the same event is refused (`ALREADY_FILED`) — over-dedupe, no payout leak.

**Fix.** If field-scoped claims are intended, include the field id in `disasterAidDedupeKey` and `disasterRecoveryKey`; otherwise drop the `fieldId` argument from `claim_disaster_aid` so the surface does not imply a field scope the keys ignore.

## F7 — Low (pre-existing) — three failing tests in `tests/unit/engine/insurance-claims.test.ts`

Not caused by this audit; recorded for completeness:
- `crop-insurance claim workflow > timely documented reports clear the adjuster hold`
- `crop-insurance claim workflow > late reports, missing documents and missing claims block settlement`
- `insurance settlement authority > a disaster-aid claim stores only aid in the shared recovery key` (fixture lacks the new `DISASTER_PREREQUISITE_MISSING` prerequisites: acreage report + active crop insurance)

## What is verified correct

- `evaluateDisasterAid` and `claim_disaster_aid` judge eligibility and the 30-day notice from the persisted filing day pair, never the caller's `reportedDay`.
- A forged event id, an out-of-window loss day, a future loss day, missing documents and excess acres are all rejected with no state change.
- A late but honest filing inside 30 days pays exactly once at `acres × rate` (120000c for 10 ac feed), due day `min(365, filedDay + 45)`.
- Ledger prefixes, notices, event records and the pre-filing `stateHash` are unchanged after the late filing and the claim.
- The shared per-event recovery cap blocks the matching crop indemnity (`settledCents 0` vs `684000` with no aid filing).
- `assertStateInvariants` passes after the claim.
