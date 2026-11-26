# Findings and fixes — union representative

All findings below are **source-verified** against the current `src/` tree.
No runtime success is claimed; no dispatcher probe was executed. Prior audits
were consulted only to preserve IDs/probes and are labeled `historical` where
mentioned. Severity per prompt §6.

| ID | Severity | Stage | Finding |
|---|---|---|---|
| H-1 | High | 1, 5 | `consult_union_rep` is not a registered tool; the advertised second entry path is a phantom name |
| H-2 | High | 2, 3, 7, 12 | The `labour` advice has no consumer: 0.80/0.06 shapes only a label, and the fee buys no wage/condition outcome |
| H-3 | High | 1, 3, 6 | Fee, lag, accuracy, bias and topic are not discoverable before committing |
| M-1 | Medium | 4, 6, 8, 10 | No cancellation/refund path for a pending or unwanted consultation |
| M-2 | Medium | 5, 8, 13 | Letter route reports `dispatched:true` even when the fee debit failed |
| M-3 | Medium | 5, 8, 10, 13 | No domain-level dedup; two entry paths or later-round retries double-bill |
| M-4 | Medium | 2, 3, 4, 7 | No freshness/expiry on consultation replies; "too late" is undefined |
| M-5 | Medium | 1, 5 | Letter-route chain is hidden state (seeded letter → open → exact magic string) |
| L-1 | Low | 1 | Design docs never describe the `consult_union_rep` letter action or wage/condition advice |
| L-2 | Low | 3 | `arrivalDay` result is read via `.at(-1)` rather than the returned record id |

---

## H-1 — `consult_union_rep` is not a registered tool (High)

**Evidence (source-verified).** `src/farmbench/tools/registry/consultation.ts:17-90`
registers only `manage_consultation` (actions `request`/`status`), spread once at
`src/farmbench/tools/registry.ts:130`. A repo-wide scan finds no
`consult_union_rep` registry entry, so `findTool` returns `undefined` and
`invokeToolCore` rejects the name with `UNKNOWN_TOOL`
(`src/farmbench/runner/dispatcher.ts:937-963`). The string exists only as
`LETTER_TEMPLATES.union_notice.requiredAction`
(`src/farmbench/engine/letters.ts:43`) and as an internal branch in
`letterDispatcher` (`src/farmbench/tools/registry/letters.ts:44-53`), reachable
only through `manage_mail route` with `toolName:'consult_union_rep'`
(`letters.ts:302-324,332-372`).

**Fix (exact file/symbol).** In
`src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, add a
second `OrderedToolDefinition` named `consult_union_rep` (domain `observe`,
phase `M/A/E`, `readOnly:false`) whose `invoke` reads `brief`/`question` and
calls `requestConsultation(state, 'union_rep', 'labour', brief, state.clock)`,
reusing the same data envelope as the `request` action; add its argument keys to
`src/farmbench/tools/input-schema-fallbacks.json` under `tools.consult_union_rep`.
Keep the existing `manage_mail` letter dispatcher, but change
`src/farmbench/engine/letters.ts#LETTER_TEMPLATES.union_notice.requiredAction`
to a registered name and extend `letterDispatchRequest` with an
`argsFrom` resolver, so a routed letter and a direct tool call share one code
path. Alternatively (product decision), delete the advertised tool name from
all docs and relabel the letter action as `internal_only`.

**Positive regression scenario.** `invokeTool('consult_union_rep', {brief:'Grievance on piece-rate pay for 12 workers'})` → `ok:true`, one `ConsultationRecord` with `specialistId:'union_rep'`, `topic:'labour'`, `arrivalDay = clock.day+1`, ledger debit 5,000¢, and `findTool('consult_union_rep') !== undefined` with a schema admitting `brief`.

**Negative regression scenario.** `invokeTool('consult_union_rep_nope', …)` still returns `UNKNOWN_TOOL`; the third identical failing call locks with `LIMIT_REACHED`; adding the tool does not create a duplicate name in `TOOL_REGISTRY` (construction must still pass `TOOL_BY_NAME` uniqueness) and does not double-charge when a routed `union_notice` letter is also present (see M-3).

---

## H-2 — The labour advice has no consumer (High)

**Evidence (source-verified).** `src/farmbench/engine/consultation.ts:299-323`
derives `confidence` from `accuracy*briefQuality - bias + draw noise` and picks
a `suggestion` from a five-item generic vocabulary (`:111-119`). Repo-wide
caller scan of `consultationsFor`, `.suggestion` and `.confidence` finds exactly
one production consumer:
`src/farmbench/tools/registry/field-work-resistance.ts:127-153`, which filters
`topic==='crop' && specialistId==='agronomist'`. No `labour`/`union_rep` reply
is read by payroll, wage, compliance or cost code. The fee is therefore a pure
cost and a low draw cannot degrade any real outcome.

**Fix (exact file/symbol).** Add a live consumer for resolved `labour` advice
on a real labour decision — e.g. in
`src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, have
the wage-setting action look up the latest resolved `union_rep` consultation via
`consultationsFor(state)` and, when `suggestion==='seek_second_opinion'` or
`confidence < 0.6`, return `BELOW_ACTION_THRESHOLD` with
`enablingTool:'manage_consultation'` (mirroring the crop precedent), or otherwise
apply a bounded, state-derived wage/condition adjustment. Route the draw through
a named helper such as `unionRepLabourAdvice(state)` in
`src/farmbench/engine/consultation.ts` so both the gate and observation use one
authority. If a real wage decision is out of scope, change the tool description
and `lat.md/information-programs.md#Professional consultations` to say the
reply is advisory-only and stored, with no settlement effect.

**Positive regression scenario.** Request a union-rep consult, advance one Night
so the reply resolves, then call the wage tool: a low-confidence reply blocks or
re-prices the wage decision and the block names `manage_consultation`; a
high-confidence reply permits it. The blocked path posts no wage cash and leaves
invariants intact.

**Negative regression scenario.** With no resolved union-rep consultation, the
wage tool behaves exactly as today (bit-identical result for an otherwise
identical state); an agronomist `crop` consult does not affect the labour gate,
and a `union_rep` consult does not affect the spray gate.

---

## H-3 — Fee/lag/accuracy/bias/topic are not discoverable before paying (High)

**Evidence (source-verified).** `manage_consultation status` returns
`Object.keys(SPECIALISTS)` only (`src/farmbench/tools/registry/consultation.ts:69`)
and request rows without `costCents` or the specialist's band
(`:70-80`). The provider schema (`input-schema-fallbacks.json`) admits only
argument keys, no specialist metadata. The tool description says "Paid
specialist opinions with latency and confidence" but gives no numbers.
Consequently an agent cannot apply the prompt's core decision — "decides when
the cheap 5,000¢ fee and fastest 1-day lag are worth paying" — from the live
tool surface.

**Fix (exact file/symbol).** In
`src/farmbench/tools/registry/consultation.ts#consultationToolEntries` `status`
branch, project per-specialist metadata:
`Object.entries(SPECIALISTS).map(([id,s]) => ({id, label:s.label,
costCents:s.costCents, lagDays:s.lagDays, accuracy:s.accuracy, bias:s.bias,
conflict:s.conflict, topics:SPECIALIST_TOPICS[id]}))`, importing
`SPECIALIST_TOPICS` from `src/farmbench/engine/consultation.ts`. Publish the
same metadata in the tool `description`. Add the fields to the `status`
`outputSchema` projection in `src/farmbench/tools/registry.ts#exportToolSchemas`
if a typed output contract is desired.

**Positive regression scenario.** `invokeTool('manage_consultation',{action:'status'})` returns `specialists` entries where `union_rep` has `costCents:5000`, `lagDays:1`, `accuracy:0.8`, `bias:0.06`, `topics:['labour']`, and the provider schema description contains those numbers.

**Negative regression scenario.** Status on a fresh run with no consultations returns the metadata list plus an empty `requests` array; no fee is charged by `status`, and adding metadata does not change state hash, ledger, or any resolution behavior.

---

## M-1 — No cancellation/refund for a pending consultation (Medium)

**Evidence (source-verified).** `consultationToolEntries` supports only
`request` and `status` (`registry/consultation.ts:30-85`). `requestConsultation`
posts the fee synchronously (`consultation.ts:246-262`) and there is no reversing
posting anywhere in the module. The letter path cannot cancel either; `manage_mail`
supports `flag` but not `unroute`/`cancel` (`registry/letters.ts:132-167`).

**Fix (exact file/symbol).** Add `case 'cancel'` to
`src/farmbench/tools/registry/consultation.ts#consultationToolEntries` invoking
a new `cancelConsultation(state, id, clock)` in
`src/farmbench/engine/consultation.ts#cancelConsultation`: find the record by
id, reject with `NOT_FOUND` or `ALREADY_RESOLVED` when `suggestion !== undefined`
(state unchanged), otherwise remove it and post a single balanced reversal
(cash debit / professional_fees credit, amount `record.costCents`), re-deriving
`finance.cashCents` from the ledger exactly as `requestConsultation` does.

**Positive regression scenario.** Request a union-rep consult (cash −5,000¢), cancel it before the Night, and observe cash restored, one reversal posting, the record removed, and `assertStateInvariants` passing.

**Negative regression scenario.** Cancelling a resolved reply, an unknown id, or the same id twice returns a specific code, posts nothing, and leaves cash/NAV unchanged; no path mints more than the original fee.

---

## M-2 — Letter route marks a failed debit as `dispatched` (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry/letters.ts#letterDispatcher`
returns `state` unchanged when `requestConsultation` fails
(`:45-53`). `src/farmbench/engine/letters.ts#routeLetter` cannot distinguish
that from success: it sets `dispatched = true` whenever the dispatcher did not
throw (`:345-366`), and the tool returns `dispatched` to the agent
(`registry/letters.ts:158-164`). An `INSUFFICIENT_FUNDS` or cap rejection is
therefore reported as a successful dispatch with no consultation and no fee.

**Fix (exact file/symbol).** Change `LetterActionDispatcher` in
`src/farmbench/engine/letters.ts#LetterActionDispatcher` to return
`{ state: FarmState; ok: boolean; code?: string }`, update
`letterDispatcher` (`src/farmbench/tools/registry/letters.ts:36-56`) to return
`ok: result.ok` (and `code: result.code` on failure), and have `routeLetter`
set `dispatched` and the letter's `dispatched` flag only when `ok === true`,
returning `DISPATCH_FAILED` with the code otherwise. Update the `manage_mail
route` result projection at `registry/letters.ts:158-164` to expose the code.

**Positive regression scenario.** Route a `union_notice` letter with sufficient cash: one consultation record, one 5,000¢ debit, `dispatched:true`, `matchesRequired:true`.

**Negative regression scenario.** Route the same letter with cash below 5,000¢ (or after six union-rep consults): `DISPATCH_FAILED` naming `INSUFFICIENT_FUNDS`/`RECORD_CAP_EXCEEDED`, no consultation record, no ledger posting, `dispatched` absent, and the letter still open/unrouted so it can be retried.

---

## M-3 — No domain-level dedup; two entry paths or later rounds double-bill (Medium)

**Evidence (source-verified).** `requestConsultation` builds
`id = CONSULT-<year>-<day>-<requests.length>` (`consultation.ts:234`), so every
call is unique and chargeable; it checks only caps, not an existing equivalent
request (`:213-222`). The dispatcher's idempotency key is
`native:${session.roundsUsed}:${digest}` or `${callId}:${digest}`
(`dispatcher.ts:775-793`): identical calls in different rounds, or a
`manage_mail route` plus a direct `manage_consultation request` for the same
grievance, are distinct charges. `assertConsultationState` checks id uniqueness
and caps but not economic duplication (`invariants-extra.ts:1012-1043`).

**Fix (exact file/symbol).** In
`src/farmbench/engine/consultation.ts#requestConsultation`, add a dedup key
derived from persisted state — e.g. `${specialistId}:${topic}:${clock.yearIndex}:${clock.day}:${brief.trim()}` (and `letterId` when invoked from mail) — stored on the record; if a matching pending record exists, return `ok:true` with the existing `id` and `costCents` and make no new posting. In `src/farmbench/tools/registry/letters.ts#letterDispatcher`, pass the `letterId` into `requestConsultation` as an optional dedup key so a routed letter and a later direct request cannot both debit for the same notice. Keep the dispatcher idempotency key unchanged; dedup belongs in the domain.

**Positive regression scenario.** Route a `union_notice` letter, then request the same consultation directly the same day: exactly one record, one 5,000¢ debit, the second call returns the original id and `costCents:5000`.

**Negative regression scenario.** Two genuinely different briefs or two different specialists on the same day still create two records and two balanced charges; a sixth union-rep request is still allowed and the seventh returns `RECORD_CAP_EXCEEDED` with no debit.

---

## M-4 — No freshness/expiry on consultation replies (Medium)

**Evidence (source-verified).** `ConsultationRecord`
(`src/farmbench/engine/consultation.ts:121-136`) has arrival dates but no
expiry. `advanceConsultationNight` resolves a reply once (`:291-297`) and
`consultationAlerts` keeps arrived-but-unresolved items at `medium` with no
staleness cutoff (`:348-369`). The only advice consumer selects the most recent
resolved crop consult by arrival date with no age bound
(`field-work-resistance.ts:134-139`). There is no "too late" outcome.

**Fix (exact file/symbol).** Add `validThroughDay` (or `expiresYearIndex`/
`expiresDay`) to `ConsultationRecord` in
`src/farmbench/engine/consultation.ts#ConsultationRecord`, set it at resolve time
from a published `CONSULT_ADVICE_FRESHNESS_DAYS` constant, and expose a helper
`consultationAdviceFresh(state, id, clock)`. Have
`src/farmbench/engine/consultation.ts#consultationAlerts` downgrade or drop
expired replies with an `CONSULT_REPLY_EXPIRED` notice, and have any labour
consumer (H-2) refuse stale advice with `ADVICE_EXPIRED` plus
`enablingTool:'manage_consultation'`. Extend
`assertConsultationState` in `invariants-extra.ts` to validate the new fields.

**Positive regression scenario.** A reply resolved on day *d* with a 7-day
freshness band is accepted on day *d+6* and rejected with `ADVICE_EXPIRED` on day *d+8* (after the Night ticks), with a specific alert.

**Negative regression scenario.** Runs with no consultations remain unchanged; a reply at the year boundary expires into the next year with integer-safe day math (`addInfoDays`) and no invariant failure.

---

## M-5 — Letter-route chain is hidden state (Medium)

**Evidence (source-verified).** The only way to reach the internal
`consult_union_rep` dispatch is: `manage_mail receive` generates a letter on the
`mail.arrival` stream where `union_notice` is 1 of 5 templates
(`src/farmbench/engine/letters.ts:178-200`); the agent must `open` it
(`routeLetter` returns `PREREQUISITE` otherwise, `:338-341`); and must pass
`toolName:'consult_union_rep'` exactly — a name absent from `exportToolSchemas`
and from design docs. The `manage_mail` description says "record which existing
tool should handle an opened letter" although `consult_union_rep` is not an
existing tool (`registry/letters.ts:67-68`).

**Fix (exact file/symbol).** With H-1's registered tool in place, update
`src/farmbench/engine/letters.ts#LETTER_TEMPLATES.union_notice.requiredAction`
to `'manage_consultation'` and add a `requiredActionArgs` map consumed by
`letterDispatchRequest` so routing supplies `action:'request',
specialistId:'union_rep', topic:'labour'`. Extend
`src/farmbench/tools/registry/letters.ts#lettersToolEntries` description and
`manage_mail open` result data with the resolved tool name and prerequisite
chain (`receive → open → route`). If the letter path is instead deemed
out-of-scope, mark the template `no_dispatch` and stop advertising the action.

**Positive regression scenario.** Opening a `union_notice` letter returns a
`requiredAction` that is a real registered tool name, and routing it creates a
consultation without the agent guessing a magic string.

**Negative regression scenario.** A `union_notice` that arrives but is never opened remains unrouted with a specific `PREREQUISITE`/due alert; routing with a wrong tool name returns a validation rejection and does not mark the letter dispatched.

---

## L-1 — Design docs omit the letter action and wage/condition advice (Low)

**Evidence (committed-artifact).** `lat.md/information-programs.md:51-55`
documents `SPECIALISTS`, `requestConsultation`, `advanceConsultationNight`,
`consultationAlerts`, `consultationToolEntries` (`manage_consultation`) and
`assertConsultationState`, but never mentions `consult_union_rep`, the
`union_notice` letter required action, or wage/working-condition advice. The
prompt assumes both exist.

**Fix (exact file/symbol).** Update
`lat.md/information-programs.md#Professional consultations` and
`lat.md/information-programs.md#Physical letters and light triage` to name the
actual tool surface and the `union_notice → consult_union_rep` dispatch
(including whether it is a registered tool after H-1), and to state explicitly
that the reply is a confidence-scored bounded suggestion with no wage/condition
effect until H-2 is implemented. This is a documentation-only change; do not
use `plans/` or `deferred/` as status evidence.

**Positive regression scenario.** `lat check` passes and the doc's source links resolve after the wording change.

**Negative regression scenario.** No code behavior or state hash changes; no new tool registration is implied by the doc alone.

---

## L-2 — `arrivalDay` result reads the last request instead of the returned record (Low)

**Evidence (source-verified).** `src/farmbench/tools/registry/consultation.ts:54-55`
returns `arrivalDay: consultationsFor(result.state).at(-1)?.arrivalDay ?? null`
after a successful request. It is correct today because `requestConsultation`
appends, but it couples the result to array order rather than to
`result.data.id`.

**Fix (exact file/symbol).** In that `request` branch, resolve by id:
`consultationsFor(result.state).find((r) => r.id === result.data.id)?.arrivalDay ?? null`.

**Positive regression scenario.** After a successful union-rep request, the
returned `arrivalDay` equals `clock.day + 1` and matches the stored record for
the returned id.

**Negative regression scenario.** If a future change inserts/reorders records,
the result still reflects the requested id; no current test or state hash changes.

---

## Historical cross-reference (not status evidence)

Prior audits preserved related probe IDs: `agent-extra-readiness/information/
paid-consultation-farmer/` (fee/cap/latency probes; `historical`) and
`agent-extra-readiness/information/postal-letter-triage-farmer/` (probe showing
`consult_union_rep` as `UNKNOWN_TOOL`; `historical`). Current status in this
report is derived from current source only; those files were not used to decide
any finding.
