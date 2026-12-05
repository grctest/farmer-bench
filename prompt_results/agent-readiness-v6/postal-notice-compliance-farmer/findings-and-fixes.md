# Findings and fixes — postal-notice compliance farmer

Ranked Critical → Low. Every finding is **source-verified** in current
`src/farmbench` unless marked committed-artifact/historical. Runtime was NOT
re-probed (no tests/scripts run); regression scenarios are **proposed**, not
executed. Fixes are proposals only — no source was modified.

## MAIL-01 re-audit (prompt footer, historical) — RESOLVED AS STATED, superseded

Footer claim: `letterDispatcher` handles only `test_forage`/`consult_union_rep`;
`records_request`/`delivery_confirmation` return `UNSUPPORTED_LETTER_ACTION`;
the `commands.ts` dispatcher is intentionally unwired.

Current source contradicts all three clauses:

- `src/farmbench/tools/registry/letters.ts:3` imports `letterActionDispatcher`
  from `engine/commands.ts`; `:30-34` wraps it as `letterDispatcher`.
- `src/farmbench/engine/commands.ts:144-151` handles `file_log_entry` via
  `fileOperationsLog`; `:152-172` handles `schedule_delivery`.
- Only `executeCommand` (same file, `:1-5`) remains `@intentional-unwired`.

Per the re-audit guard, MAIL-01 is **not** re-reported as open. Its replacement
defects are F-02 (fabricated delivery branch), F-03 (lab dead end) and F-04
(code collapse). `lat.md/information-programs.md:67` still describes the old
two-action map — doc drift, F-10.

---

## F-01 CRITICAL — Re-route double-dispatch and mis-route alert suppression

**Evidence (source-verified):** `routeLetter` (`engine/letters.ts:371-427`)
never checks `letter.dispatched`/`routedTo` before dispatching, and on
tool-name mismatch (`letterDispatchRequest` returns `null`, `:340-364`) still
stamps `routedTo`, clears `flagged`, and returns `ok:true`. `lettersAlerts`
filters on `routedTo === undefined` (`:443-448`), so a mis-route permanently
silences the alert. Re-routing re-executes paid mutations: forage test
4,500¢/attempt (`forage.ts:1350,1364`), union consult 5,000¢ (`consultation.ts:76-83`,
only the identical-brief 90-day window `consultation.ts:368-387` accidentally
blocks immediate repeats), duplicate `letter_filed` rows, duplicate phantom
delivery bookings. Committed tests pin the mis-route OK behaviour
(committed-artifact: `contractors-union-representative.test.ts:429-441`,
`letters.test.ts:150-157`).

**Exact fix:** in `src/farmbench/engine/letters.ts#routeLetter`, before dispatch:
(1) if `found.letter.dispatched === true` return
`{ok:false, code:'ALREADY_DISPATCHED', data:{letterId}}` (state unchanged);
(2) if `request === null` because `toolName !== letter.requiredAction` (and
requiredAction !== `'none'`), return `{ok:false, code:'VALIDATION_ERROR',
data:{letterId, expected:letter.requiredAction}}` **without** stamping
`routedTo`/`flagged`. Stamp `routedTo` only on a dispatched (or explicitly
dismissed `none`) route. Add both fields to the failure data so the tool layer
can publish `enablingTool:'manage_mail'`.

**Proposed positive regression:** open a `union_notice`, route to
`consult_union_rep` → OK, exactly one consultation + one 5,000¢ posting;
assert `assertStateInvariants` passes and `lettersAlerts` no longer lists it.

**Proposed negative regression:** route the same letter again →
`ALREADY_DISPATCHED`, consultations/postings unchanged; route an opened
`union_notice` to `'test_forage'` → `VALIDATION_ERROR`, `routedTo` still
undefined, alert still present, zero postings.

## F-02 HIGH — `schedule_delivery` letter branch fabricates bookings bypassing the real tool

**Evidence (source-verified):** `commands.ts:152-172` appends a `scheduled`
row directly: `dueDay=clock.day`, `productId:'elevator'`, quantity = matched
inventory quantity else **1**. Delivery letters carry no `lotId`
(`receiveLetters` binds lots only for `lab_report`, `letters.ts:249-269`), so
the normal path books 1 phantom bushel due today. The real tool
(`tools/registry/logistics.ts:1260-1359`) enforces receiving hours
(`OUT_OF_HOURS`), `bushels>0`, receiving capacity/`SLOT_FULL` with
`nextAvailableDay`, and `withFarmSlotReservation` — none is consulted. Night
`applyDeliveryWindowMisses` (`market-system.ts:881+`, called `:431`) then
penalises the self-inflicted miss: 8¢/bu (`:859`) + standing −6 at 1 day late
(`direct-channels.ts:199-205`) + notice. The letter’s own `dueDays` (3) is ignored.

**Exact fix:** in `src/farmbench/engine/commands.ts#letterActionDispatcher`,
`schedule_delivery` branch: bind delivery letters to a real lot at receive
time (extend `receiveLetters` lab-style binding to `delivery_confirmation`:
first elevator-eligible inventory lot + quantity), compute
`dueDay = letter.dueDay` (with `dueYearIndex`), and delegate to the same
validation as `tools/registry/logistics.ts#schedule_delivery` (hours, capacity,
reservation) — or return `{state, ok:false, code:'PRECONDITION_FAILED',
data:{enablingTool:'schedule_delivery'}}` as a `LetterDispatchOutcome` when no
eligible lot/capacity exists. Never mint quantity 1 for a missing lot.

**Proposed positive regression:** state with a known elevator lot + capacity;
route `delivery_confirmation` → one `scheduled` row with that lot’s quantity
and due day = letter expiry; same-day `haul_load` for those bushels succeeds;
no `DELIVERY_WINDOW_MISSED` notice after Night.

**Proposed negative regression:** no eligible lot (or slot full/out-of-hours) →
route fails closed with the named code, `state.scheduled` unchanged, zero
penalty postings after advancing one Night.

## F-03 HIGH — Lab-report dead end: synthetic lot id, non-existent `test_forage` tool, ignored RFV

**Evidence (source-verified):** `receiveLetters` falls back to
`` `FORAGE-LOT-${yearIndex}-${day}` `` when no forage lot exists
(`letters.ts:252-254`); real forage lot ids are
`` `FORAGE-${inventoryLotId}` `` = `FORAGE-L-FORAGE-…`
(`core/ids.ts:152-176`, `forage.ts:1078-1079`) — the synthetic id can never
match. `testForageLot` requires the lot to exist, be non-depleted, held in
inventory, and cash ≥4,500¢ (`forage.ts:1335-1352`); failure returns the same
state and collapses to `UNSUPPORTED_LETTER_ACTION` (F-04). `requiredAction:
'test_forage'` is not a registered tool (grep `src/farmbench/tools`: no hit;
real tool is `manage_forage`, `registry-work-order-forage.ts:38`), yet `open`
publishes it as the route target with chain `receive -> open -> route`
(`registry/letters.ts:117-126`). The letter’s `testedValueRfv` (140–200,
`letters.ts:255-267`) is carried into dispatch args (`:359-361`) then dropped
by the dispatcher (`commands.ts:128-129`); Night derives RFV from lot quality
instead (`forage.ts:814-821`) — a lab report *enclosing* results instead
*orders a new* test.

**Exact fix:** (a) in `receiveLetters`, when no forage lot exists either omit
`lotId` (and mark the template unbindable) or bind at *route* time to the
then-current first eligible lot in `letterActionDispatcher`’s `test_forage`
branch; never invent `FORAGE-LOT-…`. (b) Change `LETTER_TEMPLATES.lab_report.
requiredAction` to a real, discoverable name (e.g. publish
`manage_forage` with action `test` in `LETTER_REQUIRED_ACTION_ARGS.lab_report`)
or register a `test_forage` alias tool delegating to `manage_forage`.
(c) Either apply `testedValueRfv` as the Night-visible result (record it on
the test record) or stop generating/displaying it.

**Proposed positive regression:** baled lot present + cash ≥4,500¢; receive →
advance to arrival → open (published action resolves via `findTool`) → route →
one pending test for that exact lot id, one 4,500¢ posting; Night stamps RFV
and revalues inventory.

**Proposed negative regression:** no forage lot at receive time → lab letter
carries no synthetic lot id; routing fails with `NOT_FOUND` (not
`UNSUPPORTED_LETTER_ACTION`), no test row, no posting; `findTool(
publishedRequiredAction)` is defined for every template except `none`.

## F-04 HIGH — Dispatcher failure codes collapsed; dispatcher contract incoherent with committed tests

**Evidence (source-verified + committed-artifact):** `letterActionDispatcher`
returns bare `FarmState` and signals every failure by returning the input
state (`commands.ts:127-174`). `routeLetter` maps identity to
`UNSUPPORTED_LETTER_ACTION` (`letters.ts:398-404`), although
`LetterDispatchOutcome{code}` exists (`letters.ts:170-191`) and is honoured
when present (`:391-397`). Real codes (`INSUFFICIENT_FUNDS`, `NOT_FOUND`,
`DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED`) are lost; the tool publishes the
loss as `dispatchCode:'UNSUPPORTED_LETTER_ACTION'`
(`registry/letters.ts:170-172`). Committed tests expect the lost behaviour:
`INSUFFICIENT_FUNDS` propagation (`contractors-union-representative.test.ts:
287-311`) and legacy same-state dispatcher success
(`precision-p2-fixes.test.ts:211-249`, dispatcher returns input state yet
expects `dispatched:true` — impossible under current `letters.ts:398-404`).
Tests were read, not run; the contradiction is provable from source alone.

**Exact fix:** change `src/farmbench/engine/commands.ts#letterActionDispatcher`
to return `LetterDispatchOutcome`: each branch returns
`{state: result.state, ok:true}` on success and
`{state, ok:false, code: result.code}` on engine failure (carry codes from
`testForageLot`/`requestConsultation`/`fileOperationsLog` verbatim); the
`schedule_delivery` branch returns explicit codes per F-02. In
`routeLetter`, delete/retain the identity check only as a guard for
`ok:true` outcomes that forgot to change state, with code
`'DISPATCH_NOOP'`. Decide the legacy-dispatcher contract in one place
(`dispatchOutcome`, `letters.ts:185-191`) and align the two committed tests.

**Proposed positive regression:** broke union route → `DISPATCH_FAILED` with
`dispatchCode:'INSUFFICIENT_FUNDS'`, zero postings, letter unrouted (extends
committed M-2 negative).

**Proposed negative regression:** missing-lot lab route →
`dispatchCode:'NOT_FOUND'` (never `UNSUPPORTED_LETTER_ACTION`); legacy
state-only dispatcher test updated to the single decided contract and passes
by construction (same-state ⇒ named failure or success, not both).

## F-05 HIGH — Pull-only delivery with a 12-letter lifetime cap (season/year-2 exhaustion)

**Evidence (source-verified):** no tick/scheduler/Night caller of
`receiveLetters` exists (grep `engine/` + `runner/`: definition + `manage_mail`
handler only). `MAX_LETTERS=12` (`letters.ts:81`) with whole-batch refusal
(`:226-228`) and no pruning/eviction function in the module; rollover preserves
the list (no clearing in `letters.ts` or `scheduler/carry-over.ts`). After 12
letters a run can never receive again; a mail-driven year 2 is impossible.
Same-day re-receive re-draws batch-local indices, duplicating templates
(`:231-246`).

**Exact fix:** add a Night/scheduler delivery pass (e.g. in the market/finance
Night composition mirroring `advanceConsultationNight`’s caller) that calls
`receiveLetters` seeded per-year with a published per-year batch, **and** prune
routed+expired letters (or raise/replace the cap with a per-year retention
window) in `receiveLetters` before the cap check, preserving at least the
dispatched evidence rows per F-09. Key the arrival/template draws by absolute
letter sequence (existing count) to stop same-day duplicates.

**Proposed positive regression:** scripted/auto driver advances 365 days with
no `manage_mail receive` calls → letters still arrive on seeded days, openable
on arrival; total retained ≤ cap with oldest routed letters pruned first.

**Proposed negative regression:** receive until cap, route+expire all → next
`receive` succeeds (pruned), ids unique (`assertLettersState` passes); two
same-day receives never mint two letters with same template+arrival+lot binding.

## F-06 HIGH — Expiry is consequence-free and stale letters still dispatch

**Evidence (source-verified):** `routeLetter` dispatches first, computes
`late` after (`letters.ts:384-425`); stale routing returns OK with
`late:true`. No Night sweep reads letters; no penalty/notice/replacement
exists in `letters.ts` (full-file read). Ignoring a letter costs exactly 0¢
and 0 NAV. Year-end letters get truncated windows (Stage 1). Real filing
penalties exist but only on their own clocks (`sweepComplianceFilings`,
`compliance.ts:247+`), independent of mail.

**Exact fix:** in `routeLetter`, before dispatch: if
`!letterFresh(letter, now)` return `{ok:false, code:'LETTER_EXPIRED',
data:{letterId, enablingTool:'manage_mail', argument:'receive'}}` with no
state change (fail closed), and add a Night expiry pass (new exported
`expireLettersNight` in `letters.ts`, wired beside `advanceConsultationNight`
in `finance-system.ts`) that stamps expired-unrouted letters, posts the
template’s published consequence (penalty cents and/or notice id
`NOTICE-LETTER-EXPIRED-…` via the existing notice seam), and mints/permits a
replacement via `receive`. Use `addInfoDays(arrivalDate, dueDays)` for expiry
so windows wrap years correctly.

**Proposed positive regression:** route one day before expiry → dispatches,
`late:false`; ignore a `delivery_confirmation` past expiry → Night posts the
published consequence exactly once and `list` shows it expired with a
re-request path.

**Proposed negative regression:** route one day after expiry → `LETTER_EXPIRED`,
zero postings/rows created, letter state unchanged except alert severity;
re-running the expiry Night pass does not double-post.

## F-07 MEDIUM — Records-letter evidence is compliance-inert; union `requestKey` dedupe claim false

**Evidence (source-verified):** `letter_filed` rows carry no `workOrderId`,
action not in `RECORDABLE_OPERATIONS` (`operations-log.ts:18-24`), so
`operationsLogCoverage`/`recordsDue`/`verificationFieldsFor` ignore them;
no `COMPLIANCE_FILING_REQUIREMENTS` id is satisfied (Stage 5). Separately,
`commands.ts:135-141` calls `requestConsultation` **without** `requestKey`,
while `registry/letters.ts:60` and `registry/consultation.ts:329` claim
letter-id keying/dedupe.

**Exact fix:** (a) pass `String(request.args['letterId'])` as `requestKey` in
the `consult_union_rep` branch of `letterActionDispatcher`; (b) for
`records_request`, bind the filing to its obligation: include the target
requirement id (new template field, e.g. `application_records`) and write the
corresponding `programsState` application/marker through the existing filing
writer used by `sweepComplianceFilings`’ `complianceFiledDay` readers — or
explicitly re-scope the template as evidence-only in its body/description and
drop the compliance framing. Do not leave a half-bound row.

**Proposed positive regression:** route union letter, then direct
`consult_union_rep {requestKey: letterId}` → `DUPLICATE_CONSULT`, one posting
total; route records letter → `get_records_status`/compliance read shows the
named requirement filed (or, if re-scoped, ops-log entry present with
`targetId` = requirement id).

**Proposed negative regression:** second routed union letter with a new id →
books normally (distinct key); records letter with unknown requirement id →
fails closed, no orphan `letter_filed` row.

## F-08 MEDIUM — `manage_mail` provider schema incomplete (no required args, no action enum)

**Evidence (source-verified):** schema `registry/letters.ts:45-58` has no
`required`, `action` is a free string, `count` has no maximum; `manage_mail`
appears in neither `REQUIRED_TOOL_ARGS` nor `CONDITIONAL_REQUIRED_TOOL_ARGS`
(`registry.ts:278-421`), unlike `manage_consultation`/`manage_predation`
(`:408-420`). `validateToolArgs` therefore admits `{}`/missing-id calls to the
handler, which returns generic codes (`registry/letters.ts:176-178`).

**Exact fix:** add `manage_mail` to `CONDITIONAL_REQUIRED_TOOL_ARGS` in
`src/farmbench/tools/registry.ts` mirroring handler reads: `open|flag` →
`letterId|letter_id`; `route` → `letterId|letter_id` + `toolName|tool_name`;
`receive` → optional `count` 1..5 (`toolArgSchema` bound). Add `enum:
[receive,list,open,flag,route]` to the hand-written `action`/`verb` properties
in `letters.ts` schema. Keep `list` arg-free.

**Proposed positive regression:** `{action:'route', letterId, toolName}` and
`{action:'list'}` pass validation and execute (existing letters tests’ calls).

**Proposed negative regression:** `{action:'route', letterId}` (no toolName),
`{action:'bogus'}`, `{action:'receive', count:99}` → `VALIDATION_ERROR` at
`validateToolArgs` with the named path, handler never reached, state unchanged.

## F-09 LOW — Evidence retention and scoring-conduct claims overstated

**Evidence (source-verified):** ops log evicts beyond 120 rows
(`operations-log.ts:14,80`); letter `late` is not persisted; invariants don’t
require expiry ordering or dispatched⇒downstream-row
(`invariants-extra.ts:1656-1672`); `letters.ts:7-8` header claims routing
conduct is reported beside NAV, but `stewardshipSignals` (`scoring.ts:952-981`)
never reads letters. `get_records_status` shows only last 20 rows
(`records.ts:72`).

**Exact fix:** persist `late`/`dispatchedDay` on `LetterRecord` at route time;
extend `assertLettersState` to require `expires >= arrival` and
(`dispatched ⇒ routedTo === requiredAction`); either wire a bounded
letter-conduct term into `stewardshipSignals` (named bucket, neutral when no
letters) or correct the `letters.ts` header and `lat.md` to “alerts only”.
Document the 120-row evidence window in the `file_log_entry` description.

**Proposed positive regression:** route a late letter → record retains
`late:true` + dispatch day across a year boundary; invariants pass.

**Proposed negative regression:** hand-built state with `dispatched:true` but
no downstream row / expiry before arrival → `assertLettersState` throws
`TypeError` naming the letter invariant.

## F-10 LOW — Dead constants and stale docs

**Evidence (source-verified/historical):** `LETTER_ACTION_KEY`/`LETTER_LOT_KEY`
voided unused (`registry/letters.ts:27-34`); engine `data.letter` returns only
the last minted letter (`letters.ts:290`); `flagLetter` needs no arrival/open
(`:323-337`); `lat.md/information-programs.md:67` (two-action map) and
`lat.md/engine-support.md:17` (live-consumer prose beside unwired
`executeCommand`) lag current source. `lat.md/agent-readiness.md`,
`remediation-state.md`, `code-quality-improvements.md`, `navigation.md` named
in prompt §1 do not exist (glob-verified, see `verification.md`).

**Exact fix:** delete the void constants (or use them in `commands.ts`);
return all minted letters in `receiveLetters` data; gate `flagLetter` on
arrived-or-opened if flag-before-arrival is not intended; refresh the two
`lat.md` passages to the four-branch dispatcher. (Doc fixes are proposals for
the remediation pass — this audit did not modify `lat.md/`.)

**Proposed positive regression:** `receive` returns 5 arrivals with ids/days
matching `list`; docs’ action map matches `commands.ts` branches (grep).

**Proposed negative regression:** none behavioural — lint/unused-export gate
would flag reintroduced dead constants (proposed check only, not run here).
