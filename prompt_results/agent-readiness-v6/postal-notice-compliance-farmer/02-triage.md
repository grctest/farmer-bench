# Stage 2 — Triage (`openLetter`, `flagLetter`, `routeLetter`)

**Stage verdict: PARTIAL/UNSAFE — open/flag prerequisites are real, but classification exposes a non-existent tool for lab reports, and mis-routing silently suppresses the letter.**

Claims are **source-verified** unless marked committed-artifact. Runtime not re-probed.

## Evidence matrix

| Gate / trace element | Public tool / action + exact schema | Registration & availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed (open/flag/list) | Same single `manage_mail` schema (`registry/letters.ts:45-58`); `list` needs no id, `open`/`flag` need `letterId`/`letter_id`, `route` needs `letterId`+`toolName`/`tool_name` — **none of this is schema-required** (no `required`, no conditional clauses; `manage_mail` absent from `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS`, `registry.ts:278-421`) | Registered/provider-visible/M-A-E as in `01-delivery.md`; `validateToolArgs` passes incomplete calls through to the handler (`runner/tool-validation.ts:106-157`, invoked `runner/dispatcher.ts:1362-1364`) | `open` → `openLetter` + template/args/chain projection (`registry/letters.ts:110-129`); `flag` → `flagLetter` (`:130-141`); `list` → `lettersFor` map + `lettersAlerts(state).length` only (`:89-109`) — list loses severity/`daysToDue` detail the alert objects carry | None (pure state reads/writes; no Night pass) | `opened`/`flagged` booleans on `LetterRecord` (`letters.ts:109-110`); invariant requires both boolean, non-empty subject/id, valid template (`invariants-extra.ts:1656-1672`). **No invariant** ties `opened` to arrival, `flagged` to anything, or `routedTo` to `requiredAction` | `lettersAlerts` feeds `buildObservation` alerts (`observe-views.ts:3398`); `list` publishes `fresh`, `expiresAt`, `dueDay`, `routedTo` (`registry/letters.ts:95-105`) but only an alert **count** | None (triage posts nothing) | `openLetter`, `flagLetter`, `routeLetter`, `letterDispatchRequest` (`engine/letters.ts:306-427`) | source-verified |

## Complete trace

### Open
- `openLetter(state, letterId)` (`letters.ts:306-320`): unknown id → `NOT_FOUND`; `now < arrival` (absolute `yearIndex*365+day` arithmetic, `:309-312`) → `PREREQUISITE`; otherwise sets `opened:true`. Re-opening an opened letter succeeds (idempotent). **No expiry check**: an expired letter opens exactly like a fresh one.
- Tool projection (`registry/letters.ts:117-126`) returns the full letter, its template, `requiredAction`, `requiredActionArgs` (only `union_notice` has any: `{specialistId:'union_rep', topic:'labour'}`, `letters.ts:74-78`), and the literal chain `'receive -> open -> route'`.
- **False promise for lab reports**: `requiredAction:'test_forage'` is published as if it were a routable tool. Grep of `src/farmbench/tools` finds **no tool named `test_forage`**; the real forage tool is `manage_forage` (`tools/registry-work-order-forage.ts:38`). `supplier_flyer.requiredAction='none'` is likewise not a tool. Only `consult_union_rep`, `file_log_entry`, `schedule_delivery` are real tool names. The committed M-5 test checks registered-ness only for `union_notice` (committed-artifact: `tests/unit/entity-readiness/contractors-union-representative.test.ts:391-415`).

### Flag
- `flagLetter(state, letterId, flagged=true)` (`letters.ts:323-337`): unknown → `NOT_FOUND`; otherwise sets the flag with **no arrival/opened/expiry prerequisite**. Tool default: `input['flagged'] !== false` → true (`registry/letters.ts:132`).
- Effect is presentational only: flagged (or overdue) unrouted letters raise alert severity to `high` (`letters.ts:458-459`). Flagging a future letter is allowed and has no effect until arrival.

### Route classification — `routeLetter`
Signature: `routeLetter(state, letterId, toolName, dispatch?)` (`letters.ts:371-427`).
1. Unknown id → `NOT_FOUND` (forged ids fail closed here — verified; see `05-evidence.md`).
2. Unopened → `PREREQUISITE` (`:379`). Empty `toolName` → `VALIDATION_ERROR` (`:380`). **No check that `toolName` is a registered tool.**
3. `letterDispatchRequest(letter, toolName)` (`:340-364`) returns `null` unless `toolName === letter.requiredAction` (and non-empty, non-`'none'`). When non-null, args are built **from the letter**: `{letterId, action, reliability, ...LETTER_REQUIRED_ACTION_ARGS[template], lotId?, testedValueRfv?}`. Caller-supplied dispatch args do not exist at this seam — good — but the downstream dispatcher reads only `action`/`lotId`/`letterId` and **drops `reliability` and `testedValueRfv`** (`engine/commands.ts:127-129`; see `03-action.md`).
4. **Mis-route path (the triage defect):** if `toolName !== requiredAction`, `request` is `null`, dispatch is skipped entirely, yet the function still writes `routedTo: toolName`, clears `flagged`, and returns `ok:true` with `dispatched` unset (`:382-426`). The tool layer reports `matchesRequired:false, dispatched:false` (`registry/letters.ts:158-161`) but the letter now has `routedTo !== undefined`, so `lettersAlerts` filters it out forever (`letters.ts:443-448`). One mistyped route permanently silences the letter in observation; there is no “unroute” action. The only recovery is a second `route` call with the correct name — possible precisely because there is no routed-guard (see Stage 3, F-01).
5. **No deadline invention, but no deadline use either:** `dueDay`/`expiresDay` are carried on the record and projected by `list`, but `routeLetter` never compares against them except to stamp `late` **after** dispatch (see `04-expiry.md`).
6. Committed tests pin the mis-route behaviour as intended: M-5 negative expects `code OK, dispatched:false` for `toolName:'not_a_registered_tool'` (committed-artifact, `contractors-union-representative.test.ts:429-441`), and `letters.test.ts:150-157` routes an arbitrary first-arrived letter to `'test_forage'` **without a dispatcher** and expects success + alert removal. These are read as committed artifacts, not run.

## Stage defects feeding findings

- T-1 Mis-route marks routed, clears flag, kills alert, returns OK → **F-01**.
- T-2 `requiredAction` published as a tool name when it is not one (`test_forage`, `none`) → **F-03**.
- T-3 Schema has no required/conditional args or action enum → **F-08**.
- T-4 `flagLetter`/`openLetter` lack arrival/expiry symmetry (flag-before-arrival allowed, open-after-expiry allowed) → Low (F-10).
