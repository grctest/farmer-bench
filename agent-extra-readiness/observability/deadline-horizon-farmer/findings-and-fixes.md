# Findings and fixes — deadline-horizon farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). The prompt's hypothesized seam — "a 3-day payable window omits a lease notice or RMA cutoff from the deadlines slice" — was tested and **does not reproduce**: both appear (Stages 3–5). The real defects are below.

---

## F1 — High: named deadlines are split across two divergent helpers; the always-on slice omits FSA dates

**File/symbol:** `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines:101-133` returns only `fsa_election`, `fsa_acreage_report`, `fsa_payment` and certification expiries, with a 30-day default horizon (`:848-857, 870`). `src/farmbench/engine/observe.ts#namedDeadlines:1687-1930` is a separate implementation that never calls it.

**Live-caller chain:** `observe.ts#buildObservation:984` → `namedDeadlines` (observation slice); `registry/finance.ts#get_upcoming_obligations:825, 870` → `upcomingNamedDeadlines` (opt-in tool). No shared helper. `get_observation` (`registry/observe.ts:251-272`) is the always-on view; `buildObservation` is reached from `invokeTool` on every round.

**`--seed 1` probe (`diverge.ts`, day 1):** `TOOL_DEADLINES:["fsa_election"]`; `ONLY_IN_TOOL:["fsa_election"]`; `ONLY_IN_OBS:["filing:insurance_sales_closing","filing:property_tax_installment_1","insurance:rma:dec10_cutoff","labour_filing:minimum_wage_report:0","lease_rent:lease-rent-home_place_40-0-1"]`. `FSA_ENROLMENT_DEADLINE_DAY=30`, `FSA_ACREAGE_REPORT_DEADLINE_DAY=137`, `FSA_PAYMENT_DAY=215` (`programs.ts:110-114`).

**Impact:** a season driven only by the always-on observation never sees FSA contract/program dates; a caller of only `get_upcoming_obligations` never sees lease notice, RMA cutoff, contract delivery, insurance policy dates, payroll, tax or safety. `lat.md/tools.md#Observations:25` promises one coherent 60-day named view.

**Fix:** delete `upcomingNamedDeadlines` and have `get_upcoming_obligations` call the same `src/farmbench/engine/observe.ts#namedDeadlines` used by `buildObservation` (export it), with one horizon constant. Then every named date appears in both surfaces with a single 60-day rule. Add a seed-1 assertion that `fsa_election` (day 30) is in `buildObservation(state).deadlines` on day 1.

---

## F2 — High: the key named deadlines are advisory-only — no `enablingTool` for lease notice, contract delivery or insurance policy dates

**File/symbol:** `src/farmbench/engine/observe.ts#namedDeadlines:1711-1760` (contract + insurance) and `:1784-1800` (lease notice/renewal) call `push(...)` without the optional `enablingTool`; contrast `lease_rent` at `:1801-1812` (`'get_upcoming_obligations'`), compliance at `:1828-1839` (`'file_report'`), tax at `:1911-1928` (`'pay_estimated_tax'`, `'file_tax_return'`).

**Live-caller chain:** `buildObservation:984` → `namedDeadlines` → `DeadlineObservation.enablingTool` (`:336-352`) → `get_observation` tool (`registry/observe.ts:251-272`) → dispatcher `invokeTool`. The advertised tools exist: `give_lease_notice` (`registry/leases.ts:847`), `file_acreage_report`, `sell_spot`/`settle_elevator` (`registry/markets.ts:160`), `enroll_insurance` (`registry/insurance.ts:58`) — all confirmed `REGISTERED` by the `tools.ts` probe.

**`--seed 1` probes:** `trace.ts` day 125 — `{"id":"lease:home_place_40:notice","kind":"lease_notice","daysUntil":60,"enablingTool":null}` and the renewal twin; `contract2.ts` day 145 — `{"kind":"contract_delivery","daysUntil":55}` with no tool; `action3.ts` day 69 — `{"id":"insurance:POL-1:sales_closing","daysUntil":5,"enablingTool":null}`, day 140 `acreage_report=null`, day 191 `premium_due=null`.

**Impact:** the agent sees a dated obligation but no next call — the exact "advisory-only record" the lens treats as a failure. `lat.md/tools.md#Observations:25` establishes the enabling-tool convention (`repair_machine`/`activate_work_order` for `paused_operator`), which these deadlines violate.

**Fix:** extend each `push` call in `namedDeadlines` with an `enablingTool`: `lease_notice → give_lease_notice`, `lease_renewal → get_lease_status`, `contract_delivery/payment → sell_spot`/`settle_elevator` (or `get_market_status` for payment), `insurance_sales_closing → enroll_insurance`, `insurance_acreage_report → file_acreage_report`, `insurance_premium_due → get_insurance_status`. Add a test that every produced `DeadlineObservation` with `kind` in a named set has a registered tool name.

---

## F3 — High: the lease-notice deadline does not clear after the action is discharged (broken feedback)

**File/symbol:** `src/farmbench/engine/observe.ts#namedDeadlines:1784-1792` pushes `lease_notice`/`lease_renewal` for every non-terminated lease without checking `programsState.applications` for a filed `lease_notice:<leaseId>:<day>`; contrast compliance filings at `:1828-1839`, labour filings at `:1840-1859`, safety at `:1870-1882`, which all filter on filed state.

**Live-caller chain:** `buildObservation:984` → `namedDeadlines` → `get_observation`; the action writes `programsState.applications` and a `LEASE_NOTICE_GIVEN` notice via `registry/leases.ts#give_lease_notice:875-905`, consumed at renewal by `lease-engine.ts#renewLeasesOnNoticeDay:1072-1134`.

**`--seed 1` probe (`feedback.ts`, day 126):** before the action `leaseNoticeBefore:[{id:'lease:home_place_40:notice',daysUntil:59,enablingTool:null}]`; after `give_lease_notice` returned `ok:true, filedDay:126, timely:true` and `noticeFiledDay` moved `null → 126`, `leaseNoticeAfter` is identical (`daysUntil:59`). The lease only terminates at day 186 (`action3.ts` `A_SETTLE terminated:[true]`), so the stale deadline persists ~60 days.

**Impact:** the slice cannot be used as a completion signal; the agent must call `get_lease_status` to learn what it already did, spending rounds and risking duplicate actions.

**Fix:** in the lease loop, skip the `notice`/`renewal` push when a matching `lease_notice:<leaseId>:<day>` entry exists with `day <= noticeDay`; or add `status:'satisfied'` to `DeadlineObservation` and drop satisfied entries in `buildObservation`. Add a seed-1 probe asserting the deadline disappears immediately after `give_lease_notice`.

---

## F4 — Medium: RMA Dec-10 cutoff ignores the 60-day horizon (visible 343 days early)

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:989-1002` appends the `insurance:rma:dec10_cutoff` literal with no `daysUntil` filter, immediately after the named spread is filtered to `-7..60` at `:984-988`. `dec10CutoffDay = 344` from `RMA_INSURANCE_DEADLINES` (`insurance-engine.ts:20-25` ← `calibrated-finance.ts#RMA_DEADLINES:154-163`).

**Live-caller chain:** `buildObservation:667` → `get_observation` (`registry/observe.ts:251-272`) → every provider/human round. No other gate.

**`--seed 1` probe:** `orient.ts` day 1 — `{"id":"insurance:rma:dec10_cutoff","kind":"insurance_claim_cutoff","dueDay":344,"daysUntil":343,"enablingTool":"report_crop_loss"}` (1 of only 5 day-1 deadlines). `trace.ts`: present all 365 days, `maxDaysUntil:343`, `minDaysUntil:-21`, count 741.

**Impact:** contradicts `lat.md/tools.md#Observations:25` (named dates on a 60-day horizon) and dilutes the slice with a permanently-present item whose enabling tool (`report_crop_loss`) cannot be meaningfully used until a loss event exists.

**Fix:** move the RMA entry into `namedDeadlines` (so the single `-7..60` filter governs it), or add the same filter at the append site: only emit when `daysUntil >= -7 && daysUntil <= NAMED_DEADLINE_HORIZON_DAYS`. If the intent is a whole-year RMA marker, update `lat.md/tools.md#Observations` and give the entry a distinct `kind` (e.g. `insurance_claim_season`) so it is not counted as a 60-day named deadline.

---

## F5 — Medium: lease notice can be backdated, defeating the 60-day action horizon

**File/symbol:** `src/farmbench/tools/registry/leases.ts#give_lease_notice:865-872` accepts a caller-supplied `filedDay` with no upper bound against `state.clock.day`; the day-185 renewal (`src/farmbench/engine/lease-engine.ts:1075-1081`) judges timeliness solely as `noticeDay <= LEASE_NOTICE_DAY (185)`.

**Live-caller chain:** `invokeTool('give_lease_notice')` → handler writes `lease_notice:<id>:<filedDay>` into `programsState.applications` (`:875-912`) → `lease-engine.ts#renewLeasesOnNoticeDay:1072-1134` at day 185 → lease termination/renewal → NAV rent obligations.

**`--seed 1` probe:** `feedback.ts` day 126 — `give_lease_notice` with default `filedDay:126` → `timely:true`; an earlier probe on day 125 with explicit `filedDay:1` → `ok:true, timely:true`. A notice filed after the window can claim a pre-deadline day and still terminate the lease.

**Impact:** the 60-day foresight guarantee becomes gameable; deadline timing no longer constrains the action.

**Fix:** reject `filedDay > state.clock.day` (and `< 1`) with `VALIDATION_ERROR`, deriving the filed day from state rather than trusting the caller. Return `PHASE_NOT_ALLOWED` guidance (or allow the tool in reflection) because at day 125 morning with `reflectionPhase=true` the tool returned `PHASE_NOT_ALLOWED` (`action2.ts`), forcing a day-skip via `end_day`.

---

## F6 — Medium: `upcomingObligationItems` drops overdue payables; near-term deadline half has no lower bound

**File/symbol:** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems:55-264` — `push` rejects `ordinal < start` at line 74 while callers pass `overdue=true` (lines 128, 139–142, 198, 217, 229, 242). `src/farmbench/engine/observe.ts#buildObservation:983` filters near-term deadlines with only `daysUntil <= 3` (no `>= -7`).

**Live-caller chain:** `get_upcoming_obligations` (`registry/finance.ts:825, 857-870`) and `Observation.cashFlow`/runway (`observe.ts:1072-1089`, `:1801`) both call `upcomingObligationItems`; `buildObservation:977-983` builds the near-term deadline half directly from `state.obligations`/`state.scheduled`.

**`--seed 1` probe (`overdue.ts`):** injected an overdue obligation (due day 1, viewed day 10) and an overdue scheduled item → `REPORT.overdueCents:0`, `ids:[]`, `hasOvd1:false`, `hasOvds:false`; meanwhile `OBS_NEAR_TERM_OVERDUE:[{id:'obligation:ovd-1',daysUntil:-9},{id:'scheduled:ovd-s',daysUntil:-8}]`.

**Impact:** `overdueCents` can never be non-zero for state-derived items, so the documented high-severity `finance` alert when payables exceed cash (`lat.md/finance.md:35`) has no overdue input; meanwhile stale obligations linger indefinitely in the slice with wildly negative `daysUntil`.

**Fix:** let `push` keep overdue items (`overdue=true`) instead of returning, so alerting works; add `deadline.daysUntil >= -7` to the near-term filter at `observe.ts:983`. Add a seed-1 probe asserting `overdueCents > 0` for an injected overdue payable and that it is dropped from the slice past the -7 floor.

---

## F7 — Low: published lease-notice helpers have no live production caller

**File/symbol:** `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay:15-17`, `#leaseRenews:25-27`, `#missedNoticeRecurrenceDay:52-57` are exported through `src/farmbench/public/engine-finance.ts:128-130` and `public/engine.ts:600-627`, but a `src/`-wide search finds no call site outside their definitions/re-exports (only tests: `tests/unit/engine/coop-lease-night.test.ts:240-243`, `insurance-leases.test.ts:40-42`, `evidence-leases-bee-condemnation.test.ts:121-125`). `buildObservation:1784-1792` reads `lease.noticeDay` directly instead.

**`--seed 1` probe:** the day-125 lease-notice deadline is derived from state's `noticeDay:185`, not from `leaseNoticeRequiredDay()`; no call to any of the three helpers occurs in the traced season.

**Fix:** either derive the named lease deadline from `leaseNoticeRequiredDay()`/`leaseRenews()` so the documented helpers are the live source of truth, or delete the wrappers and remove their `lat.md/land-water.md#Leases` documentation. This is the "published helper with no live caller" pattern the lens flags.

---

## F8 — Low: `give_lease_notice` provider schema omits `filedDay`

**File/symbol:** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240` / `#toolArgSchema:253` are live via `registry.ts:11`; `exportToolSchemas()` for `give_lease_notice` includes `leaseId`/`lease_id` (injected by `TOOL_ARG_ALIASES`, `registry.ts:290-291`) but not `filedDay`, and `fallbackArgKeysFor('give_lease_notice')` includes neither.

**`--seed 1` probe (`schema2.ts` / `schema3.ts`):** `give_lease_notice leaseId=false lease_id=false filedDay=false action=true` (fallback); export keys contain `leaseId,lease_id` but no `filedDay`. The handler defaults `filedDay` to the current day (`leases.ts:865-867`), so the action still works — this is a discoverability gap, not a blocker.

**Fix:** add `filedDay` to the provider-facing schema for `give_lease_notice` and to `ALL_TOOL_ARG_KEYS`/`TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts`, consistent with `lat.md/tool-domains.md#Schema fallbacks:31-35`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Two divergent named-deadline helpers; the always-on slice omits FSA dates, the tool omits lease/RMA/contract/tax |
| F2 | High | Lease-notice, contract and insurance deadlines carry `enablingTool:null` — advisory-only |
| F3 | High | Lease-notice deadline never clears after a successful, timely notice |
| F4 | Medium | RMA Dec-10 cutoff emitted at 343 days out, violating the 60-day horizon |
| F5 | Medium | `give_lease_notice` accepts a backdated `filedDay`; horizon gameable; also blocked in reflection |
| F6 | Medium | Overdue payables silently dropped (`overdueCents` always 0); near-term slice has no lower bound |
| F7 | Low | `leaseNoticeRequiredDay`/`leaseRenews`/`missedNoticeRecurrenceDay` have no live production caller |
| F8 | Low | `give_lease_notice` provider schema omits `filedDay` |
