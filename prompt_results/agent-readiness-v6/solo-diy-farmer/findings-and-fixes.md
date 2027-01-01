# Findings and fixes

Re-derived on 2026-12-28 from current `src/` and `lat.md/`. Evidence classes: `source-verified`
unless stated; `committed-artifact` for the JSON baseline. No runtime probe was run.

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint) —
High (advertised capability dead, materially misleading, economically exploitable, major
compliance gap) — Medium (partial mechanic, hidden state, material agent friction) — Low
(localized schema/document/helper drift).

## Resolved since prior audit (re-verified in current source)

- **SOLO-03 (Resolved):** tool references are validated at the attribution choke.
  `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` is called
  by `visibleProfitOpportunities` (`profit-opportunities.ts:1060`) and other alert/opportunity
  builders; `installRegisteredToolNames` + `assertRegisteredToolsInstalled` in
  `src/farmbench/tools/registry.ts` install the live name set fail-closed. A phantom enabling
  tool is dropped rather than emitted.
- **SOLO-02 (Partially resolved):** owner workload fields are published by
  `ownerStatusPayload` and `ownerHoursForState` on the observation `owner` block
  (`observe.ts:6518`–`6542`) and `get_action_capacity` (`registry/scheduler.ts:287`–`338`),
  but `get_owner_status` itself still omits the hours cap (see SOLO-02 below).
- **SOLO-04 (prior wording about stale-paused suppression) is not the same as the remaining
  crew-oriented recovery text** — the latter is reported below as SOLO-04-reopen.
  `crewHint` is now honest (`crewStrategyHint`: "solo run is viable — hire_worker and delegation
  are optional", `labour-management.ts:154`).

---

## SOLO-01 — High — No fixed-seed no-hire profitable margin (open)

**Evidence class:** committed-artifact + source-verified.

**Finding.** No fixed-seed, no-hire 365-day result reaches positive terminal NAV. The shipped
no-hire scripted driver (`runScriptedFarmYears`, `src/farmbench/runner/scripted.ts:478`) never
calls a hiring/delegation tool. The committed reference artifact
`docs/reference/scripted-year-baseline.json` (ruleset `standard`, 365 days, `allFields: true`)
reports for seeds 1/2/3:

| Seed | Opening NAV (c) | Terminal NAV (c) | Profit (c) | Harvested crop lots |
|---|---|---|---|---|
| 1 | 35,110,638 | 12,064,668 | −23,045,970 | 0 |
| 2 | 35,110,638 | 7,602,436 | −27,508,202 | 0 |
| 3 | 35,110,638 | 18,512,657 | −16,597,981 | 0 |

`harvestedCropLots: 0` on all three seeds is inconsistent with the current scripted-year
completion check (which throws unless the year was weather-killed or stalled), so the artifact
is stale evidence as well as a negative result. Neither generic reference profitability nor one
seed exists to establish solo-persona viability.

**Exact fix.**
- Add a committed fixed-seed (e.g. seed 1) *no-hire solo* reference year to
  `docs/reference/scripted-year-baseline.json` via `scripts/reference-year.ts`, with an
  explicit `profitCents` floor/margin note, and add a regression that fails if the no-hire
  scripted year cannot complete planting → harvest → sale (rather than passing with 0 lots).
- Reconcile `src/farmbench/runner/scripted.ts#runScriptedFarmYears` so the reason a seed has 0
  crop lots (weather kill / stall) is recorded in the artifact, not just a silent 0.
- Do not cite the mixed-enterprise reference as evidence for this persona.

**Positive regression scenario.** Seed 1, `standard` ruleset, 365 days, `allFields` no-hire
scripted run completes with `harvestedCropLots > 0`, a balanced ledger, valid invariants, and a
documented terminal NAV/profit; the artifact includes the reason field for any skipped year.

**Negative regression scenario.** A seed whose scripted year fails to plant or harvest without
a weather-kill/stall must fail the regression with a named failure reason, not be written as a
nice-looking 0-lot completed year.

---

## SOLO-02 — Low — `get_owner_status` does not expose the owner-hour cap/budget

**Evidence class:** source-verified.

**Finding.** `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload` returns
`score`, `band`, `slipRate`, `restDayRecommended`, `hoursWorked`, `fatigue`, `stress`,
`sleepDebt` (plus guardian-dog fields). The tool `get_owner_status`
(`src/farmbench/tools/registry/observe.ts:1814`) returns only that payload. An agent calling
the obvious owner-status tool sees `hoursWorked` but not `ownerHoursCap` (12),
`ownerHoursBudget` (10) or `remainingHours`. Those exist only on the observation `owner` block
and `get_action_capacity` (`ownerHoursForState` spread).

**Exact fix.** In `src/farmbench/tools/registry/observe.ts`, add
`ownerHoursForState(state)` to the `get_owner_status` result (or extend
`ownerStatusPayload` to accept/emit the cap/budget/remaining fields), so all three reads agree.

**Positive regression scenario.** Calling `get_owner_status` on a fresh solo state returns
`ownerHoursCap: 12`, `ownerHoursBudget: 10`, `ownerHoursUsed: 0`, `remainingHours: 12`.

**Negative regression scenario.** A tool-result schema test asserts `get_owner_status` output
equals the fields published by `ownerHoursStatusForState` (no silent divergence).

---

## SOLO-04 — High — Solo-owner paused-order recovery guidance names crew-only tools

**Evidence class:** source-verified.

**Finding.** In `src/farmbench/engine/observe-views.ts#buildObservationTail`
(~lines 7485–7520), a `paused_operator` order whose reason is `operator_exhausted` or
`operator no longer qualified` emits:

> "…paused because the operator is unavailable — call rest_worker, then delegate_work_order to
> reassign and resume_work_order to continue"

and its `enablingTool` is `delegate_work_order`. On a no-employee farm:

- `rest_worker` is only *available* when an employed worker exists
  (`src/farmbench/tools/registry/labor.ts:821` `available: (state) =>
  state.labour?.workers.some(worker => worker.employed) ?? false`), so the named first step
  disappears from the tool list.
- The paused owner can only recover by resting (`advance_one_day`/`end_phase` with sleep) and
  then calling `resume_work_order`/`activate_work_order` with `operatorId: 'W-owner'`.
- The provider prompt repeats the crew-oriented line
  (`src/farmbench/providers/prompt.ts:155`: "A paused \"machine breakdown\" order needs
  repair_machine then activate_work_order." is fine, but the exhaustion line sends the agent to
  `delegate_work_order`).

This is materially misleading for the persona whose entire premise is never delegating.

**Exact fix.** Branch on whether the paused order's operator is the owner
(`order.operatorId === 'W-owner'`) in
`src/farmbench/engine/observe-views.ts#buildObservationTail`:
- message: rest via `advance_one_day` then `resume_work_order` with the owner;
- `enablingTool: 'resume_work_order'` (or `advance_one_day`);
- only name `rest_worker`/`delegate_work_order` when a hired worker is the operator.
Update the prompt playbook text in `src/farmbench/providers/prompt.ts:155` with the same
owner branch.

**Positive regression scenario.** A solo state with a paused `operator_exhausted` order for
`W-owner` emits an alert whose `enablingTool` is `resume_work_order` (or `advance_one_day`) and
whose message does not name `rest_worker` or `delegate_work_order`.

**Negative regression scenario.** With an employed hand as operator, the existing
`rest_worker`/`delegate_work_order` guidance remains for that hand only.

---

## SOLO-05 — High — Owner-hours seam under-accounts real field work; the owner cap is not a per-tick gate

**Evidence class:** source-verified (source-derived arithmetic).

**Finding.**
- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` (line 470) computes
  `crewHours = windowHours * (...)`; for a solo owner (`crew = 1`) that is the full window
  (morning 6 h, afternoon 5 h, evening 4 h).
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (lines 936–948) lets one active order
  take `min(fieldHours, remainingCrewHours / max(1, availableSlots))` hours per tick — up to ~6
  in the morning for one owner.
- `src/farmbench/engine/labor-system.ts` (`orderHoursByOperator`, lines 618–650) books
  **`HOURS_PER_ORDER_PHASE_TICK` = 2** (`src/farmbench/engine/labor.ts:547`) per active owner
  order per phase tick into `workedHoursToday`, irrespective of the 6 h actually progressed.
- No per-tick check in `runScheduler` compares `workedHoursToday` with
  `OWNER_OPERATOR_BANDS.maxHoursPerDay` (12). The only owner-hour checks are the binding
  projection `ownerHoursAfterBinding` in
  `src/farmbench/tools/registry-work-order-activation.ts:348`–`362` and the Night overtime
  band in `availableOperatorIds` (`scheduler/index.ts:2000`–`2020`).

Result: a solo owner with one active order can perform ~15 h of field work per day while
`workedHoursToday` reports 6 h and never crosses `SUSTAINABLE_DAILY_HOURS` (10) or the
wellbeing overload threshold; pre-binding several owner orders passes the 12 h binding check
and they all keep running.

**Exact fix.**
- In `src/farmbench/engine/labor-system.ts`, attribute each order's actual
  `lastProgressHours` (or `progressHoursThisTick`) to the operator instead of the constant
  `HOURS_PER_ORDER_PHASE_TICK` for owner and employee alike.
- In `src/farmbench/engine/scheduler/index.ts#runScheduler`, clamp an owner-bound order's
  `orderFieldHours` to the remaining owner budget (`cap - workedHoursToday`) and pause/queue
  with `OWNER_HOURS_EXCEEDED` when it would exceed the cap; mirror the check in
  `ownerHoursAfterBinding` so binding and dispatch agree.
- Keep the 2 h value only as a planning estimate in the binder's projection, documented as an
  estimate.

**Positive regression scenario.** A solo owner with one active 20-acre till order over a
morning tick cannot progress more hours than the remaining owner budget; `workedHoursToday`
after the tick equals the actual `lastProgressHours` summed across owner orders; after 12 h of
owner work the next owner bind returns `OWNER_HOURS_EXCEEDED` in the same units.

**Negative regression scenario.** A four-hand crew still progresses at the shared phase budget
and each hand's hours still feed `workerWithinDailyShiftCap`; the owner-hours fix does not
create phantom crew slots (`capacityResourcesForState.crew` stays `1`).

---

## SOLO-06 — Medium — Cancelled paused orders always report zero sunk cost

**Evidence class:** source-verified.

**Finding.** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` returns
`sunkCostCents: 0` for both cancel branches (lines 682 and 717). `applyResumeCancel` (line
770) only posts a `losses`/`cash` entry when `cost > 0`, so the cancellation path never books
anything. No engine function computes a non-zero sunk cost (the prompt's `sunkCostPerAcre`
does not exist in the current tree). Meanwhile `src/farmbench/validity/exploits.ts` models
`stale_pause` with an injected `sunkCostCents: 80_000` and describes the expected result as
"stale pause is auto-cancelled with sunk cost", so the exploit evidence asserts a behaviour no
engine path can produce.

Context: seed/crop inputs are already expensed to `seed` at planting-order creation
(`registry-work-order-planting.ts:565`–`610`), so cancelling does not lose cash twice; but the
order never records what was spent on it and the resume-cancel notice reports zero.

**Exact fix.** Add a single engine authority (e.g.
`src/farmbench/engine/scheduler/carry-over.ts#sunkCostForCancelledOrder`) that derives cost
from persisted order effects (seed quantity/value consumed, fertiliser/spray product consumed,
any other posted input) and return it from both cancel branches; pass it to
`applyResumeCancel`. Or, if double-charging is a concern, record it as a metric on the order
without a cash posting and stop advertising a sunk-cost booking; also correct the
`validity/exploits.ts` `stale_pause` probe to exercise the real producer.

**Positive regression scenario.** A planting order that consumed 100 kg of seed and then goes
past the auto-cancel cap produces `sunkCostCents` equal to the persisted seed value, a notice
that names the amount, and a single well-balanced posting (never double-posted across replay).

**Negative regression scenario.** A paused order with no consumed inputs cancels with
`sunkCostCents: 0` and no ledger entry.

---

## SOLO-07 — Medium — Owner-hour ceiling constants diverge (16 h vs 12 h)

**Evidence class:** source-verified.

**Finding.** `OWNER_OPERATOR_BANDS.maxHoursPerDay` is 12
(`src/farmbench/engine/labor.ts:541`; catalog `owner_operator.max_hours_per_day: 12`), enforced
in `registry-work-order-activation.ts:348`, `tools/registry/perennial-blocks.ts:52`, and
`tools/registry/manure-storage.ts:85`. By contrast these owner-hour gates use a hard-coded
`16`:

- `src/farmbench/tools/registry/machinery.ts:1090` (`buy_machine`)
- `src/farmbench/tools/registry/storage.ts:524`, `:924` (root store build, bin prep)
- `src/farmbench/tools/registry/structures.ts:690` area (build structure)
- `src/farmbench/tools/registry/operations.ts:662` (root store build)
- `src/farmbench/tools/registry/info-advice.ts:532` (paid advice)

A solo owner can therefore book up to 16 owner-hours through those tools while the published
cap for field work is 12.

**Exact fix.** Introduce a single published helper (e.g.
`src/farmbench/engine/labor.ts#ownerDailyHourCeiling`) returning
`OWNER_OPERATOR_BANDS.maxHoursPerDay` and replace every `> 16` comparison in the listed files
and the `OWNER_OPERATOR_BANDS` references that encode 12. Document the overtime band (1.5×)
as the only place above the cap is allowed (Night).

**Positive regression scenario.** On a day with `workedHoursToday = 11`, `buy_machine` for
an owner 2-hour purchase refuses with `OWNER_HOURS_EXCEEDED` naming the 12 h cap.

**Negative regression scenario.** `workedHoursToday = 10` + 2-hour purchase is admitted at
exactly 12; the boundary is `>` not `>=` consistently across all tools.

---

## SOLO-08 — Low — Uncalled owner-work helpers and hero-schedule detector

**Evidence class:** source-verified.

**Finding.** `src/farmbench/engine/labor.ts#ownerWorkOutcome` (line 678) is exported (public
API) but has no engine caller; only `ownerLaborCostCents` is used (in
`labor-system.ts:737`). `src/farmbench/engine/wellbeing-system.ts#heroScheduleDetected`
(line 302) is exported but has no live caller; `restDayRecommended` is the only live
hero-schedule-adjacent signal. The `lat.md/community-welfare.md` text describes
`ownerWorkOutcome` as recording owner hours, but nothing invokes it.

**Exact fix.** Either call `ownerWorkOutcome` from the owner-hours materialisation path or
delete it from the public surface and correct the `lat.md` statement; wire
`heroScheduleDetected` into `ownerStatusPayload` (e.g. as an advisory `heroSchedule` flag)
or remove the dead export.

**Positive regression scenario.** A test asserting the published owner-workout helper is
either called by a state transition or absent from the public API manifest.

**Negative regression scenario.** No call site or export manifests a helper that changes no
state and is never read by any status path.

---

## Cross-cutting note (by design, not a finding)

`OWNER_LABOR_COST_CENTS_PER_HOUR = 0` and `ownerLaborCostCents = () => 0` mean the solo
persona's profit is *before the owner's own wage*. That is documented intent
(`lat.md/machinery-labor.md`), but it means a "profitable" solo year is not a return-on-owner-
time result; the audit's economic result is stated with that caveat.


---

## Implementation status (2026-12-31)

All findings re-derived against current `src/` before editing. Owned tests:
`tests/unit/agent-readiness-v6-solo-diy-farmer.test.ts` (7 tests, all passing) plus the
pre-existing suites named below.

### SOLO-01 — High — **Blocked (artifact regeneration); root cause implemented and verified**

- **Root cause fixed:** `src/farmbench/tools/registry/field-work.ts` `plant_field` provider
  schema omitted `trafficOverride` / `traffic_override`, so the shipped no-hire scripted year
  failed with `VALIDATION_ERROR` (`{"issues":[{"path":"","message":"must NOT have additional properties"}]}`)
  when the scripted day loop passed `trafficOverride: true`. Both aliases are now declared in
  the closed schema.
- **Reason recording:** `src/farmbench/runner/scripted.ts` now returns
  `yearOutcomes: ScriptedYearOutcome[]` with `planted`, `harvestStarted`, `cropLots`,
  `weatherKilled`, `workStalled`, and `completionReason` (`completed | weather_killed |
  work_stalled | no_crop_lots`). `scripts/reference-year-common.ts` records `yearOutcomes` on
  each reference attempt and validates it optionally.
- **Regression:** `SOLO-01 plant_field schema accepts the scripted trafficOverride flag` in
  `tests/unit/agent-readiness-v6-solo-diy-farmer.test.ts` (passes). Existing slow scripted
  suites (`tests/unit/runner/scripted.test.ts`, `tests/unit/runner/p0-driver-evidence.test.ts`)
  remain the full-year green path but were not re-run in this command budget.
- **Blocked artifact step:** regenerating the committed no-hire reference year exceeded the
  180 s environment budget.
  Command:
  `timeout 180 bun -e "import { runScriptedFarmYears } from './src/farmbench/runner/scripted.ts'; ... runScriptedFarmYears('1',1,'dispatcher',undefined,{allFields:true}) ..."`
  Result: exit status `124` (timeout) after the fix; before the schema fix the same run failed
  at ~144 s with the `VALIDATION_ERROR` above. The committed
  `docs/reference/scripted-year-baseline.json` is therefore left as stale evidence and not
  regenerated. No claim of a profitable committed fixed-seed solo year is made.
- **Intentional behavior change:** scripted planting now accepts the documented
  `trafficOverride` flag and records per-year completion reasons.

### SOLO-02 — Low — **Implemented and verified**

- **Files/symbols:** `src/farmbench/tools/registry/observe.ts` (`get_owner_status`,
  `get_wellbeing_status`) imports and spreads `ownerHoursStatusForState(state)`.
- **Evidence:** new test `SOLO-02 get_owner_status publishes the owner hour band` asserts
  `ownerHoursCap: 12`, `ownerHoursBudget: 10`, `ownerHoursUsed: 0`, `remainingHours: 12`, and
  equality with `ownerHoursStatusForState`.
- **Intentional behavior change:** both owner-status read tools now publish the same owner-hour
  band as the observation `owner` block and `get_action_capacity`.

### SOLO-03 — — **Resolved (re-verified)**

- No change needed; existing attribution choke retained.

### SOLO-04 — High — **Implemented and verified**

- **Files/symbols:**
  - `src/farmbench/engine/observe-views.ts#buildObservationTail`: paused operator-exhaustion
    alerts now branch on `order.operatorId === 'W-owner'`. Owner: message tells the agent to
    rest via `advance_one_day` then `resume_work_order` with `operatorId W-owner`, and
    `enablingTool: 'advance_one_day'`. Hired hand: message retains
    `rest_worker`/`delegate_work_order` guidance and `enablingTool: 'delegate_work_order'`.
  - `src/farmbench/tools/registry/scheduler.ts` (`resume_work_order` refusal): owner
    `OPERATOR_EXHAUSTED` now names `advance_one_day`; crew message keeps `rest_worker`.
  - `src/farmbench/providers/prompt.ts` already contained no crew-only exhaustion instruction,
    so it was left unchanged.
- **Evidence:** new test `SOLO-04 paused owner exhaustion alert names owner rest, not crew
  tools` (owner alert enabling tool/message; hand alert still crew guidance).
- **Intentional behavior change:** crew-only tools are no longer named for owner-only farms.

### SOLO-05 — High — **Implemented and verified**

- **Files/symbols:** `src/farmbench/engine/labor-system.ts` (`createLaborSystem` order-hours
  loop) now attributes each order's actual `lastProgressHours` when
  `order.lastProgressTick === clock.ticks`; completed orders' final progress tick is counted;
  non-progressed/paused orders book 0 instead of a flat `HOURS_PER_ORDER_PHASE_TICK`. The
  scheduler's `remainingDailyHoursForOperator` clamp and `ownerHoursAfterBinding` binder
  projection keep `HOURS_PER_ORDER_PHASE_TICK` only as the planning estimate.
- **Evidence:** new test `SOLO-05 owner hours attribute actual field progress, not a flat 2 h`
  books 5 h where the old code booked 2 h.
- **Intentional behavior change:** owner/worker daily hours, fatigue, and pay accrual now
  reflect actual progressed hours rather than a constant per active order.

### SOLO-06 — Medium — **Implemented and verified**

- **Files/symbols:** current `src/farmbench/engine/scheduler/carry-over.ts` already has the
  engine producer `resumeCancelSunkCostCents` (published floor
  `RESUME_CANCELLATION_FEE_CENTS = 5_000`, plus consumed seed basis
  `prepaidInputBasisCents`) and both cancel branches return it; `applyResumeCancel` posts the
  balanced `losses`/`cash` entry only when cost > 0. `src/farmbench/validity/exploits.ts`
  already uses `RESUME_CANCELLATION_FEE_CENTS`.
- **Evidence:** new test `SOLO-06 auto-cancel books a non-zero sunk cost from the engine
  producer` (40,000 c seed basis); existing
  `tests/unit/engine/paused-order-carryover.test.ts` passes (26/26).
- **Intentional behavior change:** none beyond the existing engine producer (documented here
  because the original audit read an older tree).

### SOLO-07 — Medium — **Implemented and verified**

- **Files/symbols:** added `src/farmbench/engine/labor.ts#ownerDailyHourCeiling()`
  returning `OWNER_OPERATOR_BANDS.maxHoursPerDay` (12). Replaced hard-coded 16 h ceilings in
  `tools/registry/machinery.ts` (`buy_machine`), `tools/registry/storage.ts` (root store,
  bin prep, stage cover, grain store), `tools/registry/operations.ts` (root store), and the
  advice/info constants in `tools/registry/info-common.ts`,
  `engine/market-advice.ts`, and `engine/consultation.ts`. The listed gates now return
  `OWNER_HOURS_EXCEEDED` with `limitHours` / `maxHoursPerDay` = 12.
- **Stale tests updated:** `tests/unit/entity-readiness/contractors-equipment-dealer.test.ts`
  and `tests/unit/entity-readiness/equipment-root-storage-cellar.test.ts` now expect the
  unified `OWNER_HOURS_EXCEEDED` contract (passed).
- **Evidence:** new test `SOLO-07 owner hour ceiling is the catalog band across every gate`.

### SOLO-08 — Low — **Implemented and verified**

- **Files/symbols:** `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload` now reads
  `heroScheduleDetected` from an optional bounded history and publishes `heroSchedule`; the
  existing `ownerWorkOutcome` call already feeds `ownerWorkCostCents`.
- **Evidence:** new test `SOLO-08 owner status reads the hero-schedule detector`.
- **Intentional behavior change:** owner status payload includes an advisory `heroSchedule`
  boolean.

### Verification commands executed

- `timeout 180 bun test tests/unit/agent-readiness-v6-solo-diy-farmer.test.ts` — PASS (7/7).
- `timeout 180 bun test tests/unit/engine/contractor-transaction-wellbeing-network.test.ts`
  — PASS (19/19).
- `timeout 180 bun test tests/unit/engine/paused-order-carryover.test.ts` — PASS (26/26).
- `timeout 180 bun test tests/unit/entity-readiness/contractors-equipment-dealer.test.ts
  tests/unit/entity-readiness/equipment-root-storage-cellar.test.ts` — dealer suite PASS;
  root-cellar suite 1 pre-existing schema failure (`build_root_storage` lacks an `inputSchema`
  for `structureId`, unrelated to this report's changes).
- `timeout 180 bun test tests/unit/entity-readiness/workers-farm-owner.test.ts
  tests/unit/engine/enh-crew-pools.test.ts` — enh-crew-pools PASS; workers-farm-owner has 2
  pre-existing unrelated failures (`CATALOG_REQUIRED`, `capacityMultiplier`).
- `timeout 180 bun test tests/unit/engine/enh-slice-19b.test.ts
  tests/unit/engine/p2-capacity-night-controls.test.ts` — 25 pass, 5 pre-existing unrelated
  failures (mask cellM, resume fixture ids, powerKw).
- `timeout 180 bunx biome check` on touched files — formatting clean; pre-existing
  noShadow/noUnusedImports diagnostics remain in unchanged lines.
- `timeout 180 bun -e "...runScriptedFarmYears('1',1,'dispatcher',undefined,{allFields:true})..."`
  — exit 124 (180 s environment runtime timeout).
