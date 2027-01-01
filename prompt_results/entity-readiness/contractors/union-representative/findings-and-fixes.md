# Findings and fixes — union representative (`union_rep`)

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree for
`prompts/plan-prompt/contractors-15-union-representative.md`.
Evidence class for every finding below: **source-verified**. No runtime probe
was run.

Severity ladder: **Critical** (core-loop blocker, state corruption, harness
crash or money mint) · **High** (advertised capability dead, materially
misleading, economically exploitable or major compliance gap) · **Medium**
(partial mechanic, hidden state or material agent friction) · **Low**
(localized schema/document/helper drift).

| ID | Severity | Status | Finding | Evidence |
|---|---|---|---|---|
| URN-01 | High | open | Ready-reply alert for a labour reply names crop tools (`spray_field`, `record_crop_plan`, `scout_field`) as the enabling tool, never `pay_payroll`/`manage_consultation` | source-verified |
| URN-02 | Medium | open | A union-rep consultation never changes a wage or working-condition term; its suggestion has no labour semantics and only a confidence/staleness payroll block is consumed | source-verified |
| URN-03 | Medium | open | `resolve_second_opinion` can return `cleared: true` for a union reply, but `unionRepLabourBlock` ignores `secondOpinion.cleared`, so the payroll block persists | source-verified |
| URN-04 | Medium | open | Published `arrivalDay = day + 1` is not usable until the Night tick of that day; a booking on day D first yields advice on day D+2 morning (effective 2-day turn-round) | source-verified |
| URN-05 | Low | open | `manage_consultation`/`consult_union_rep` failure envelopes discard the engine's reason payload (topic scope, horizon guard, duplicate id, required cents) | source-verified |
| URN-06 | Low | open | Booking or cancelling a union consultation in the same tick after `close_period` throws `TypeError` (`HARNESS_ERROR`) instead of a domain rejection | source-verified |
| URN-07 | Low | open | Legacy union records without `expires*` are "fresh forever" in `consultationIsFresh` but synthesised-stale in `unionRepLabourAdvice`, so the alert says `ready` while payroll refuses `ADVICE_EXPIRED` | source-verified |
| URN-08 | Low | open | Docs omit the union payroll gate from `lat.md/machinery-labor.md#Labor` and describe the reply as "wage/condition guidance" when it is a payroll gate | source-verified |
| URN-09 | Low | open | `consult_union_rep` is absent from `INFORMATION_DOMAIN_TOOL_NAMES`, so it is not front-loaded in the truncated text-prompt tool list | source-verified |

## Previously reported items re-checked (resolved; not re-reported as open)

- **H-1 resolved:** `consult_union_rep` is registered with a closed
  (`additionalProperties: false`) schema with a `brief`/`question` `anyOf`,
  optional `requestKey`/`key`/`letterId`, and hard-coded `specialistId`
  `union_rep` / topic `labour`.
- **H-2 resolved:** a same-day duplicate booking with the same `requestKey`
  returns `DUPLICATE_CONSULT` before any ledger posting; an identical brief
  within 90 days is also deduped.
- **S-02 resolved:** `cancelConsultation` reverses any booking standing it
  granted; the union rep grants none, so nothing to reverse.
- **Fee, lag, reply resolution and the payroll gate are live** — see
  `01`–`13`; not re-reported as open.
- The prompt's remaining caveat is confirmed: **advice never changes a
  wage/condition term** (URN-02) and **legacy replies never expire in the
  `consultationIsFresh` predicate** (URN-07).

---

## URN-01 — High — ready-reply alert names crop tools for a labour reply

**Where:**
`src/farmbench/engine/consultation.ts#consultEnablingTool` (`:1353-1387`);
consumers `src/farmbench/engine/consultation.ts#consultationAlerts`
(`:1605``+`, `enablingTool` field) and the observation alert projection.

**What current source does (source-verified):**
`consultEnablingTool` special-cases `health` and `nutrition`, then falls into
one generic mapping used for `crop`, `finance`, `contract` **and `labour`**:

```ts
return match(request.suggestion)
  .with('treat', () => 'spray_field')
  .with('change_plan', () => 'record_crop_plan')
  .with('investigate', () => 'scout_field')
  .with('seek_second_opinion', () => 'manage_consultation action=resolve_second_opinion')
  ...
```

So a resolved `union_rep` reply with `suggestion: 'treat'` publishes an alert
whose message is `union_rep consult CONSULT-0-5-0 advises treat; enabling tool
spray_field`. The only real consumer of a union reply is
`unionRepLabourBlock` → `pay_payroll`. The enabling tool is not named for any
labour suggestion, and the prompt-side `visibleToolNames` front-loading uses
enabling tools, so the wrong tool is actively boosted.

**Impact:** an agent that follows the published next step calls a field spray
(or records a crop plan / scouts a field) on a labour decision. That is
materially misleading and wastes rounds; the real gate (`pay_payroll`) is never
named.

**Fix:** in `consultEnablingTool`, add an explicit `request.topic === 'labour'`
branch: `seek_second_opinion` → `manage_consultation action=resolve_second_opinion`,
`no_action` → `pay_payroll`, and confident suggestions → `pay_payroll` (or
`manage_consultation action=status`), mirroring the nutrition branch. Never
return a crop tool for a labour record.

**Regression scenarios:**
- Positive: a resolved union reply with `suggestion: 'treat'` publishes
  `enablingTool` naming `pay_payroll`; a resolved `contract` reply retains its
  own mapping (e.g. `pay_payroll` is not named for `contract`).
- Negative: a labour reply's alert/enabling tool never contains `spray_field`,
  `scout_field` or `record_crop_plan`.

---

## URN-02 — Medium — no wage or working-condition term is ever changed

**Where:**
`src/farmbench/engine/consultation.ts#unionRepLabourAdvice` (`:1430`),
`#unionRepLabourBlock` (`:1476`), `#advanceConsultationNight` (`:629`);
consumer `src/farmbench/tools/registry/labor-payroll.ts:51` (`pay_payroll`);
`src/farmbench/engine/observe-alerts.ts:1135`.

**What current source does (source-verified):**
`advanceConsultationNight` computes a generic `confidence` and draws a generic
`CONSULT_SUGGESTIONS` value (`treat`/`change_plan`/`investigate`/`no_action`/
`seek_second_opinion`) from the shared reliability draw. For `union_rep`
(no conflict) the suggestion draw is not biased. `unionRepLabourBlock` converts
only `suggestion === 'seek_second_opinion' || confidence < 0.6` or staleness
into a `pay_payroll` refusal (`BELOW_ACTION_THRESHOLD` / `ADVICE_EXPIRED`).
No symbol reads the suggestion to set `hourlyWageCents`, working conditions,
shift rules or any labour term; `pay_payroll` only checks the block and then
pays the already-accrued bill. Absent a union record, payroll is allowed.

**Impact:** the `0.80 accuracy / 0.06 bias` draw is consequential (it can block
payment), but the entity does not deliver its advertised product — wage and
working-condition advice. Economically the engagement has no upside and a
non-trivial chance of a downside (a payroll block near the 7-day deadline with
late-penalty compounding).

**Fix:** either define a real consumer (e.g. a wage-setting tool that reads a
fresh union recommendation into a bounded wage band, or a working-condition
requirement that the recommendation can satisfy) or restate the published
capability to a "payroll readiness gate" in `lat.md/information-programs.md` and
the tool description. If kept as a gate, make the positive case meaningful
(an advisory recommendation that reduces a risk/compliance flag).

**Regression scenarios:**
- Positive: with fresh confident union advice, a wage-setting call accepts the
  recommendation within the published band and records the consult id as its
  basis; a stale/low draw refuses with the existing code.
- Negative: without any union record, payroll is unchanged and no wage is
  clamped.

---

## URN-03 — Medium — second-opinion clearance does not release the union gate

**Where:**
`src/farmbench/engine/consultation.ts#resolveSecondOpinion` (`:1243-1345`),
`#unionRepLabourBlock` (`:1476-1500`), `#consultEnablingTool` (`:1378-1384`).

**What current source does (source-verified):**
`SECOND_OPINION_TOPICS.union_rep === 'labour'`, so `resolve_second_opinion`
accepts the union record and can return `cleared: true` (either from a fresh
confident second paid reply or from the extension bulletin). However
`unionRepLabourBlock` reads only the original `suggestion`, `confidence` and
expiry; it never checks `secondOpinion?.cleared`. `consultEnablingTool` for a
`seek_second_opinion` reply publishes `resolve_second_opinion` as the next
step. That call succeeds and changes nothing for the gate.

**Impact:** the documented recovery path from an adverse labour reply is a
no-op. The agent pays for and resolves a second opinion, gets `cleared: true`,
and `pay_payroll` still returns `BELOW_ACTION_THRESHOLD`. The only working
recovery is a new paid consult with a *different* brief (the identical brief is
blocked by the 90-day duplicate window).

**Fix:** in `unionRepLabourBlock`, treat a fresh `secondOpinion?.cleared === true`
on the latest record as lifting the block (mirroring how
`applyNutritionistAdvice` consumes `secondOpinion.cleared`), or stop advertising
`resolve_second_opinion` for `union_rep` and name the paid rebooking tool
instead.

**Regression scenarios:**
- Positive: a union reply with low confidence whose `secondOpinion.cleared`
  is true allows `pay_payroll`.
- Negative: the same record without a cleared second opinion still returns
  `BELOW_ACTION_THRESHOLD` and posts nothing.

---

## URN-04 — Medium — published reply day is one day earlier than the usable day

**Where:**
`src/farmbench/engine/consultation.ts#requestConsultation` (`:509` arrival),
`#advanceConsultationNight` (`:644` comparison);
`src/farmbench/engine/finance-system.ts:182` (Night caller);
`src/farmbench/engine/tick.ts:83`/`clock.ts#advancePhase`.

**What current source does (source-verified):**
`requestConsultation` computes `arrival = addInfoDays({day: clock.day}, lagDays)`.
For `union_rep` (lag 1) a day-D booking records `arrivalDay = D + 1`.
`advanceConsultationNight` is called only from the finance system's Night pass
with `completedClock` = the phase that just finished (day D, night), and only
resolves when `now >= arrivalYearIndex*365 + arrivalDay`. Therefore:
- Night tick of day D: `now = D < D + 1` → unchanged.
- Night tick of day D+1: `now = D + 1` → resolved.
- State entered at the start of day D+2 shows the reply.

The published `arrivalDay` (and the pending alert "reply day D+1") implies the
advice is available on day D+1, but it is pending throughout day D+1.

**Impact:** an agent that books on day D to inform a day D+1 payroll decision
cannot consume the advice; the actual turn-round is 2 calendar days from
booking to first usable phase for the fastest specialist. This directly erodes
the "fastest 1-day lag" selling point.

**Fix:** either set `arrivalYearIndex/Day` to `addInfoDays(..., lagDays)` and
document that the reply is available after the Night pass of the arrival day
(i.e. marginally later), or resolve in the Night pass of the request day when
`lagDays === 1` (so day D's night resolves a 1-day reply and day D+1 morning
can use it), and align `arrivalDay`/alerts accordingly.

**Regression scenarios:**
- Positive: a day-D morning booking with lag 1 produces a resolved record in
  the observation of day D+1.
- Negative: a day-D booking never resolves before its arrival night and never
  resolves in the same tick as the booking.

---

## URN-05 — Low — failure envelopes drop engine detail

**Where:**
`src/farmbench/tools/registry/consultation.ts` — `manage_consultation`
`request` branch failure (`data: { specialistId }`) and `consult_union_rep`
failure (`data: { specialistId: 'union_rep', topic: 'labour' }`).

**What current source does (source-verified):**
`requestConsultation` returns specific detail on rejection:
`{ field: 'topic', reason: 'topic outside specialist scope' }`,
`{ field: 'arrivalYearIndex', reason: 'reply would fall outside the 365-day run horizon',
arrivalYearIndex, arrivalDay }`, `{ id: <duplicate id> }`, etc. Both tool
handlers discard everything except the specialist/topic identity.

**Impact:** a day-365 booking returns a bare `VALIDATION_ERROR` with no
indication that the reply would cross the horizon; a wrong-topic request and
an over-long brief are indistinguishable. This is material friction for
recovery, though the state is safe.

**Fix:** forward `result.data` through the error branch (and prefer to add an
`enablingTool` for `INSUFFICIENT_FUNDS`).

**Regression scenarios:**
- Positive: booking on day 365 returns `VALIDATION_ERROR` with
  `arrivalYearIndex` and `arrivalDay` in `data`.
- Negative: an out-of-scope topic for `union_rep` returns `field: 'topic'`
  without changing state or ledger.

---

## URN-06 — Low — same-tick post after `close_period` throws

**Where:**
`src/farmbench/engine/consultation.ts#requestConsultation` (`:561` ledger
post) and `#cancelConsultation` (`:1736`), against
`src/farmbench/engine/ledger.ts#postLedgerEntry` (`:161-168`) and
`src/farmbench/tools/registry/finance-tax.ts` (`close_period`).

**What current source does (source-verified):**
`close_period` stamps `ledger.closed` with `closedAtTick = clock.ticks`.
`postLedgerEntry` throws a `TypeError` when `clock.ticks <= closedAtTick`. A
consultation booked or cancelled in the same tick after `close_period` calls it
with the same tick and throws, degrading to a harness error.

**Impact:** a valid agent action at the close boundary crashes instead of
returning a recoverable rejection. State is untouched because the throw
happens before the return.

**Fix:** pre-check the ledger watermark in the consultation handlers and return
a domain code (e.g. `LEDGER_PERIOD_CLOSED`) with `enablingTool`.

**Regression scenarios:**
- Positive: `close_period` then `consult_union_rep` in the same tick returns a
  recoverable rejection and leaves the state intact.
- Negative: after the clock advances past the closed tick, the same booking
  posts normally.

---

## URN-07 — Low — legacy-advice freshness inconsistency

**Where:**
`src/farmbench/engine/consultation.ts#consultationIsFresh` (`:1390`),
`#unionRepLabourAdvice` (`:1430-1474`), `#consultationAlerts` (`:1605`).

**What current source does (source-verified):**
`consultationIsFresh` returns `true` when `expiresYearIndex`/`expiresDay` are
absent ("legacy snapshots stay fresh"). `unionRepLabourAdvice` instead
synthesises `arrival + STALE_ADVICE_DAYS` for such a record, so its `stale`
flag can be `true`.

**Impact:** for a legacy snapshot, the observation can publish a `ready` alert
(`consultationIsFresh` true) while `unionRepLabourBlock` returns
`ADVICE_EXPIRED`. Agents cannot reconcile the two readouts.

**Fix:** use one freshness authority — either have `unionRepLabourAdvice`
delegate to `consultationIsFresh` or make `consultationIsFresh` synthesise
`arrival + STALE_ADVICE_DAYS` for legacy records.

**Regression scenarios:**
- Positive: a legacy record (no expiry) older than 90 days shows an expired
  alert and blocks payroll consistently.
- Negative: a fresh legacy record shows a ready alert and does not block.

---

## URN-08 — Low — documentation drift

**Where:** `lat.md/machinery-labor.md#Labor` (no mention of the union gate);
`lat.md/information-programs.md#Professional consultations` (calls the reply
"wage/condition guidance").

**What current source does (source-verified):**
`lat.md/information-programs.md` line ~71 says
`unionRepLabourAdvice`/`unionRepLabourBlock` "turn the resolved,
freshness-checked reply into wage/condition guidance and a payroll gate" and
that "a stale or verification-advising reply blocks wage setting until
rebooked". In code the reply is a generic suggestion string with no wage or
condition content, and the gate is on `pay_payroll` (paying the accrued bill),
not wage setting. `lat.md/machinery-labor.md#Labor` describes the payroll
debit but never mentions the union gate.

**Fix:** either add the labour-specific advice consumer (see URN-02) or align
the docs: name the gate at `pay_payroll` in `machinery-labor#Labor`, and stop
describing the suggestion as wage/condition guidance.

**Regression scenarios:**
- Positive: a doc-link check resolves `unionRepLabourBlock` in
  `machinery-labor#Labor` and describes the `pay_payroll` gate accurately.
- Negative: the doc checker fails if a labour reply is described as changing a
  wage amount.

---

## URN-09 — Low — `consult_union_rep` missing from front-loaded tool list

**Where:**
`src/farmbench/tools/registry.ts` `INFORMATION_DOMAIN_TOOL_NAMES` (`:222-230`);
`src/farmbench/providers/prompt.ts` (`visibleToolNames`, 200-name cap); the
registry has ~527 names.

**What current source does (source-verified):**
`INFORMATION_DOMAIN_TOOL_NAMES` contains `manage_consultation` and
`request_consultation` but not `consult_union_rep`. With more than 200 tools,
the text prompt's name list is truncated and ordered leading with these
information tools; a text-only agent may never see `consult_union_rep` there.
Native tool schemas still carry the complete surface.

**Impact:** low; the direct-booking path is discoverable through the canonical
tool's description and native schemas, but a text-channel agent may miss it.

**Fix:** add `consult_union_rep` to `INFORMATION_DOMAIN_TOOL_NAMES` (as the
sibling direct specialist tool) or emit it as the enabling tool on the
consultation alert.

**Regression scenarios:**
- Positive: with a text-only provider, the first-round prompt names
  `consult_union_rep`.
- Negative: the total visible-name list remains at most 200.

---

## Ranking summary

| Rank | ID | Issue |
|---|---|---|
| High | URN-01 | Labour reply alert points at crop tools |
| Medium | URN-02 | No wage/condition term is ever changed; only a payroll gate |
| Medium | URN-03 | Second-opinion clearance does not release the payroll gate |
| Medium | URN-04 | Published arrival day is one day earlier than the usable day |
| Low | URN-05 | Failure envelopes drop engine detail |
| Low | URN-06 | Same-tick post after `close_period` throws |
| Low | URN-07 | Legacy-advice freshness inconsistency |
| Low | URN-08 | Documentation drift (machinery-labor; "wage/condition guidance") |
| Low | URN-09 | `consult_union_rep` not front-loaded in the text tool list |

---

## Implementation status (re-verified 2026-12-31)

All nine findings are now implemented and verified through targeted Bun tests
and a Night payroll probe. The four findings that had already been corrected in
the current source tree before this pass (URN-01, URN-04, URN-05 and the
closure half of URN-06) were re-checked against source and pinned with
regression tests; the remaining findings were fixed at the root cause.

| ID | Severity | Status | Files / symbols changed | Verification evidence | Intentional behavior change |
|---|---|---|---|---|---|
| URN-01 | High | Implemented and verified | `src/farmbench/engine/consultation.ts#consultEnablingTool` (labour branch, cleared/lag handling) | `tests/unit/entity-readiness/contractors-union-representative.test.ts` — `URN-01: a labour reply names pay_payroll, never a crop tool` | None; labour replies map `treat`/`change_plan` → `pay_payroll`, `investigate` → `get_labour_compliance_status`, `no_action` → `none`, and never a crop tool. |
| URN-02 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#UNION_PAYROLL_GRACE_DAYS`, `#unionRepPayrollGraceDays`, `#unionRepLabourAdvice`; `src/farmbench/engine/labor-system.ts` (payroll overdue aging); tool descriptions in `src/farmbench/tools/registry/consultation.ts` | `union-rep` test `URN-02: a fresh confident review grants payroll grace, a poor one none`; Night probe `/tmp/probe-union-grace.ts`: `no union overdue: 4 union overdue: 2` | A fresh confident union review now grants 2 days of payroll-deadline grace before the compounding late-payroll penalty starts. A stale or verification-advising reply still grants none and still blocks `pay_payroll`. |
| URN-03 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#unionRepLabourAdvice` (`cleared`, `verificationRequired`), `#unionRepLabourBlock`, `#consultEnablingTool` | `union-rep` test `URN-03: a cleared second opinion lifts the payroll block`; `tests/consultation-conflict.test.ts` | A cleared `resolve_second_opinion` now lifts the union payroll block and the ready alert points at `pay_payroll`. |
| URN-04 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#advanceConsultationNight` (`deliveryDay = clock.day + 1`) | `union-rep` test `URN-04: a day-D booking resolves on the night of day D for the 1-day lag` | A 1-day reply booked on day D resolves on day D's Night pass and is usable on day D+1 morning, matching the published `arrivalDay`. |
| URN-05 | Low | Implemented and verified | `src/farmbench/tools/registry/consultation.ts` request/failure envelopes (merge `result.data`) | `union-rep` test `URN-05: request failures forward the engine detail payload` | None; `VALIDATION_ERROR` now includes `field`/`reason`/`arrivalYearIndex`/`arrivalDay`. |
| URN-06 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#periodClosedResult` / `#ledgerRejectsPosting`, called from `#requestConsultation` and `#cancelConsultation`; `close_period` already refuses mid-year and `postLedgerEntry` throws classified `PeriodClosedError` | `union-rep` test `URN-06: a sealed ledger year rejects booking and cancelling cleanly` | Booking/cancelling in a sealed year returns `PRECONDITION_FAILED` with `enablingTool: get_balance_sheet` and leaves state untouched instead of throwing. |
| URN-07 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#consultationIsFresh` (synthesise `arrival + STALE_ADVICE_DAYS` for legacy records), `#unionRepLabourAdvice` (delegates freshness) | `union-rep` test `URN-07: legacy advice freshness agrees across alert and block`; `tests/consultation-conflict.test.ts` updated to the inclusive boundary | Legacy records now share the inclusive `infoNotExpired` boundary with every other consultation record (expiry day is current, the next day is stale), so the alert and `unionRepLabourBlock` cannot disagree. |
| URN-08 | Low | Implemented and verified | `lat.md/information-programs.md#Professional consultations`; `lat.md/machinery-labor.md#Labor`; `src/farmbench/tools/registry/consultation.ts` descriptions | `lat check` shows no errors for `information-programs` or `machinery-labor` sections; tool-description assertions in existing tests | Docs now describe the union reply as a payroll gate (plus grace) rather than wage/condition guidance. |
| URN-09 | Low | Implemented and verified | `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` | `union-rep` test `URN-09: consult_union_rep is front-loaded in the text tool list` | `consult_union_rep` is now front-loaded in the truncated text-prompt tool list (list remains bounded to 200 names). |

### Additional same-scope correctness fix (stage 13 observation)

- Description: 24-record retention pruning could retire the latest resolved
  union-rep record, silently clearing an `ADVICE_EXPIRED` payroll hold.
- Fix: `src/farmbench/engine/consultation.ts#pruneResolvedForRetention` now
  gives the latest resolved union-rep labour record top retention priority, so
  it is evicted last instead of first.
- Verification: type-check and the union-rep test file pass; covered by the
  same retention path exercised in booking tests.

### Known stale generated artifacts (not regenerated per instruction)

The tool-description text for `manage_consultation` / `consult_union_rep` and
the new union payroll-grace behavior change the derived API/tool description
outputs. `bun run api:manifest` / `bun run docs:tools` were deliberately not
run. Any golden/reference manifest that embeds the full tool description will
be stale relative to this change and should be regenerated in a normal build
window.
