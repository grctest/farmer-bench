# Findings and fixes — postal-letter triage

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/engine probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); all probes completed before a concurrent agent broke an unrelated file (`soil-grading.ts`).

---

## F1 — Critical: `routeLetter` dispatches only when a caller injects a dispatcher, and the live tool never does

**File/symbol:** `src/farmbench/engine/letters.ts#routeLetter:271-307` — `dispatch?: LetterActionDispatcher` at line 275 is optional; the tool is invoked only at lines 284-286, and `dispatched:true` is stamped only at line 300. Without a dispatcher the function still returns `ok:true` at line 302 after stamping `routedTo` (line 298).

**Live-caller chain:** `src/farmbench/tools/registry/letters.ts#lettersToolEntries` route case (lines 104-120) calls `routeLetter(state, letterId, toolName)` at **line 107 with three arguments** — no dispatcher. Grep across `src/` finds no other production caller. The only injection anywhere is `tests/unit/engine/precision-p2-fixes.test.ts:235-243`, a stub that returns `withLetter` unchanged. `LetterActionDispatcher` (letters.ts:118-120) and `letterDispatchRequest` (245-264) have no production consumer.

**`--seed 1` probe:** `manage_mail route` on opened lab letter `LETTER-0-1-1` with `toolName:'test_forage'` → `{ok:true, code:'OK', routedTo:'test_forage', matchesRequired:true}` while the stored letter had `dispatched:null`. Clean re-probe around a single route: `ledgerUnchanged:true`, `financeUnchanged:true`, `noticesUnchanged:true`. Effect probe routing a `file_log_entry` and a `test_forage` letter: both `ok:true`, `changed:false` (`workOrders:0`, `notices:15`, `financeCash:9540612` unchanged). Injected-dispatcher contrast: request captured and stored `dispatched:true`, proving the seam works but is unwired.

**Impact:** the documented guarantee (`lat.md/information-programs.md#Physical letters and light triage:49`, "routing invokes an existing tool") is false on every production path. Triage is advisory-only: letters are marked handled with no work done.

**Fix:** (1) extend `ToolInvocationContext` (`src/farmbench/tools/registry-types.ts`) with a bound `dispatch?: (request: LetterDispatchRequest) => ToolInvocationResult` created in `src/farmbench/runner/dispatcher.ts#invokeToolCore` near line 1308 via the same `findTool → tool.invoke(state, normalizedArgs, context)` path, with a recursion guard for `manage_mail`; (2) pass `context.dispatch` as the fourth argument at `tools/registry/letters.ts:107`; (3) change `routeLetter` to fail closed with `NOT_DISPATCHED` when no dispatcher is supplied or `letterDispatchRequest` returns `null`, and only stamp `routedTo` after a successful dispatch; (4) return `dispatched` and the downstream `code`/`data` from `manage_mail route`.

---

## F2 — Critical: two required actions name tools that do not exist

**File/symbol:** `src/farmbench/engine/letters.ts#LETTER_TEMPLATES:16-57` — `lab_report.requiredAction:'test_forage'` (line 21) and `union_notice.requiredAction:'consult_union_rep'` (line 37). `TOOL_REGISTRY` (403 tools) contains neither; the real tools are `manage_forage` (`tools/registry-work-order-forage.ts:33`, action `test` at 68-78) and `manage_consultation` (`tools/registry/consultation.ts:21`; `union_rep` is a valid `SPECIALISTS` key).

**Live-caller chain:** `LETTER_TEMPLATES` → `receiveLetters` (copies `requiredAction` into each letter at letters.ts:186) → `manage_mail open` (projects the template at `tools/registry/letters.ts:87`) → agent reads `requiredAction` → `manage_mail route toolName=<requiredAction>` (line 107) → `routeLetter` compares strings at letters.ts:249-255 → stamps `routedTo:'test_forage'`. No step resolves the name through `findTool`.

**`--seed 1` probe:** `requiredActionToolExists = {test_forage:false, none:false, consult_union_rep:false, file_log_entry:true, schedule_delivery:true}`; `invokeTool('test_forage', ...)` → `{ok:false, code:'UNKNOWN_TOOL'}`; `invokeTool('consult_union_rep', ...)` → `UNKNOWN_TOOL`. The seed-1 batch contained three `lab_report` letters, all unsatisfiable by name.

**Impact:** three of five received letters name an action no registered tool can perform. Even after F1 is fixed, a dispatcher built from `toolName` would throw `UNKNOWN_TOOL` (caught as `DISPATCH_FAILED` at letters.ts:289).

**Fix:** add a `requiredActionTool: {tool, action, argsFrom}` map to `LETTER_TEMPLATES` (e.g. `test_forage → manage_forage{action:'test',lotId}`, `consult_union_rep → manage_consultation{action:'request',specialistId:'union_rep'}`), resolve it through `findTool` at module load with a startup assertion that every non-`none` action is registered, and have `letterDispatchRequest` emit the real tool name and argument set.

---

## F3 — High: the postal lab report carries no tested value and cannot call the real forage test

**File/symbol:** `src/farmbench/engine/letters.ts#LETTER_TEMPLATES:17-24` (body claims an enclosed analysis; `dueDays: FORAGE_TEST_TURNAROUND_DAYS`) and `#LetterRecord:74-88` (no `lotId`, `rfv`, or value field); `#letterDispatchRequest:245-264` emits only `{letterId, action, reliability}`. Real test: `src/farmbench/engine/forage.ts#testForageLot:564-607` requires a `lotId` (line 566) and charges `FORAGE_TEST_COST_CENTS = 4_500` (line 89); `#advanceForageNight:356-382` resolves `rfv` and revalues the lot and inventory.

**Live-caller chain (working side):** `manage_forage action=test` (`tools/registry-work-order-forage.ts:68-78`) → `testForageLot` → `pay(...'crop_protection')` → `ForageTestRecord`; Night: `src/farmbench/engine/labor-system.ts:549` → `advanceForageNight` → `testedRfv` + inventory `valueCents` revaluation. This chain is independent of `letters.ts`.

**`--seed 1` probe:** seed-1 lab letters carry no test artifact; `dispatchRequest = {toolName:'test_forage', args:{letterId:'LETTER-0-1-1', action:'test_forage', reliability:'high'}}` (no `lotId`). Forage contrast probe: `testForageLot` → `cashDelta:-4500`, `pendingTests:1`; after 3 days and the night pass → `rfv:77`, `testedRfv:77`, `valueCentsPerKg:20→15`, inventory `valueCents:20000→15000`. The real value path works but the letter never reaches it.

**Impact:** the mechanic the prompt calls out — "a lab report disconnected from tested value" — is present. The letter's `dueDays:3` is a copied constant, and its body asserts a result it does not carry. The semantic direction is inverted (a report asks the agent to order a new test).

**Fix:** add `lotId?`/`testedRfv?` to `LetterRecord` and populate from a real `ForageTestRecord` in `receiveLetters`; add a `submit_lab_report` tool that writes the posted value through the existing `advanceForageNight` revaluation (`forage.ts:364-382`); make `letterDispatchRequest` emit `{toolName:'manage_forage', args:{action:'test', lotId}}` with `PREREQUISITE` when no lot exists; align the template body/title with the action.

---

## F4 — High: orientation hides the required action, enabling tool, and dispatch status

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` (no letters field) and `:952` (`...lettersAlerts(state)` only); `src/farmbench/engine/letters.ts#lettersAlerts:310-331` produces message `"Unrouted letter: <subject>"` with severity only; `src/farmbench/tools/registry/letters.ts:65-73` (`manage_mail list`) omits `requiredAction`/`reliability`.

**Live-caller chain:** `lettersAlerts` ← `buildObservation` (observe.ts:124, 952) ← `get_observation` tool / provider prompt; `lettersAlerts` ← `manage_mail list` (`tools/registry/letters.ts:74`). Schema exposure via `input-schema-fallbacks.json` (`manage_mail` keys include `letterId`, `toolName`) is live, so the agent *can* act but only after extra reads.

**`--seed 1` probe:** `obs0.keys` (31 keys) contains no `letters`/`mail`; `obs1.letterAlerts` are five generic `Unrouted letter: …` lines (one `high`, four `medium`) with no `requiredAction`, `toolName`, due-day text, or letter id in the message; `list.data` lacks `requiredAction` and `reliability`.

**Impact:** an agent cannot triage from its observation; it must call `list` then `open` per letter to learn the action. For two templates the eventual action name is still an unregistered tool (F2). This falls short of `lat.md/tools.md#Observations` grounding the agent before it acts.

**Fix:** add a bounded sorted `letters` view to `buildObservation` with `{id, templateId, requiredAction, dueDay, opened, routedTo, dispatched, enablingTool}`; enrich `lettersAlerts` messages with required action/tool/due day; add `requiredAction`, `reliability`, and `dispatched` to `manage_mail list`.

---

## F5 — Medium: routing to `none` or an arbitrary unknown tool is accepted; no route validation

**File/symbol:** `src/farmbench/engine/letters.ts#routeLetter:277-280` validates only that the letter exists, is opened, and `toolName.length > 0`. `letterDispatchRequest` returns `null` for `none` or a mismatch (lines 249-255), but `routeLetter` ignores that and still stamps `routedTo` and returns `OK` (lines 296-306). `manage_mail route` reports `matchesRequired` as informational data only (`tools/registry/letters.ts:115-117`).

**`--seed 1` probe:** clean route of the `supplier_flyer` with `toolName:'none'` → `{ok:true, code:'OK'}`, stored `routedTo:'none'`, `dispatched:null`. `call_test_forage` → `UNKNOWN_TOOL` when called directly, yet `route` to `test_forage` returned `OK`.

**Impact:** a letter can be "routed" to a no-op or a nonexistent tool and stop alerting, with no rejection code. `lat.md/error-model.md#Tool result codes` expects stable agent-visible codes; `OK` here is misleading.

**Fix:** in `routeLetter`, return `{ok:false, code:'NOT_DISPATCHED'}` when `letterDispatchRequest` yields `null`; in `manage_mail route`, validate `toolName` with `findTool` (`UNKNOWN_TOOL`) and `isToolAvailableInPhase` (`PHASE_NOT_ALLOWED`) before stamping; treat `none` as `no_action` that cannot be routed.

---

## F6 — Medium: `dispatched` is write-only and alerts clear without work

**File/symbol:** `src/farmbench/engine/letters.ts#LetterRecord.dispatched:87`, written only at line 300; `#lettersAlerts:318-321` filters solely on `routedTo === undefined`. Grep across `src/` finds no other reader of `dispatched` and no reader of `routedTo` outside the letters module and `manage_mail list`.

**`--seed 1` probe:** full-year run: 5 letters, `routedCount:4`, `dispatchedCount:0`; the four routed letters have `routedTo` set and `dispatched:null`, and by day 5 the observation showed only unrouted-letter alerts for the untouched letter — the four "handled" letters no longer alert.

**Impact:** the agent's todo list is cleared by recording intent, so a diligent agent believes triage is complete. No score, conduct, or night pass observes the flag.

**Fix:** make `lettersAlerts` keep a letter visible while `routedTo !== undefined && dispatched !== true`, add an alert for `routed_to_not_dispatched`, expose `dispatched` in `buildObservation`/`manage_mail list`, and feed it into conduct/scoring (`lat.md/agent-readiness.md` requires an observable effect).

---

## F7 — Medium: required actions are not grounded in farm state

**File/symbol:** `src/farmbench/engine/letters.ts#receiveLetters:145-197` — `templateId` is drawn from `uniform(seed,'mail.arrival',day,'template',index)` at lines 161-167 with no state predicate; `dueDay` is copied from the template (line 177), and `lab_report.dueDays` borrows `FORAGE_TEST_TURNAROUND_DAYS` (line 23).

**Live-caller chain:** `manage_mail receive` (`tools/registry/letters.ts:43-59`) → `receiveLetters`; no caller ever passes state-derived eligibility — the function signature is `(state, seed, count)` but `state` is used only for clock and caps.

**`--seed 1` probe:** a fresh day-1 run received three `lab_report` letters requiring `test_forage` while no `forage` seam or lot existed; arrival days 1/5/5 with due days 4/8/8. The records-request and delivery-confirmation templates are likewise emitted regardless of whether a records obligation or delivery exists.

**Impact:** required actions are random text, not state-derived work, matching the audit's "decorative text" failure mode. An agent can follow every instruction and still do work the farm does not need.

**Fix:** gate each template on a state predicate in `receiveLetters` (forage lot present, delivery scheduled, filing due, supplier relationship), emit `no_action` otherwise, and derive `dueDay` from the real deadline source rather than a template constant.

---

## F8 — Low: the only dispatcher-injection test is a no-op stub that masks the production gap

**File/symbol:** `tests/unit/engine/precision-p2-fixes.test.ts:211-247` — the injected dispatcher at lines 239-242 only records `seen.tool` and returns `withLetter`; line 246 asserts `routed.data.letter.dispatched === true` without any downstream state change. No test exercises `manage_mail route` with a dispatcher that invokes a real tool.

**`--seed 1` probe:** the production path reproduces the stub's behavior (`dispatched:null`, no downstream effect), so the test cannot distinguish the wired and unwired cases.

**Impact:** the suite provides false assurance that letter routing dispatches work, which is why the defect survived remediation passes described in `lat.md/agent-readiness.md`.

**Fix:** replace the stub with a dispatcher that calls a registered tool (e.g. `file_log_entry`), assert the operations log/work-order/test record changes, and add an integration test through `createRun → createSession → invokeTool('manage_mail',{action:'route'})` asserting `dispatched:true` and a transcript entry.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `routeLetter`'s dispatcher is never injected by `manage_mail route`; routing records intent only |
| F2 | Critical | `test_forage` / `consult_union_rep` required actions are not registered tools (`UNKNOWN_TOOL`) |
| F3 | High | Postal lab report carries no tested value; dispatch args lack `lotId`; real forage test is disconnected |
| F4 | High | Observation/alerts/list hide required action, enabling tool, and dispatch status |
| F5 | Medium | Routing to `none`/unknown tools is accepted with `OK`; no route validation |
| F6 | Medium | `dispatched` is write-only; alerts clear without any work done |
| F7 | Medium | Templates are seed-random, not grounded in state (3 lab letters with no forage lot) |
| F8 | Low | The only injection test uses a no-op stub, masking the unwired production path |
