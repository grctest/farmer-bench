# Findings and fixes — farm owner

Re-derived from the current source tree on 2026-12-30. Evidence class is
`source-verified` unless stated. No runtime probe was run.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), **Medium** (partial mechanic, hidden state, material agent friction),
**Low** (localized schema/document/helper drift).

| Id | Sev | Finding (evidence) | Exact fix |
|---|---|---|---|
| F-01 | Medium | `buildObservation` never populates the declared `owner.capacityMultiplier` (`src/farmbench/engine/observe.ts:4778` declares it; the owner block at `observe.ts:6520-6534` returns only `...ownerStatus`, `...ownerHoursForState`, `directReports`, `spanUsed`, `spanLimit`). The live owner capacity authority `fatigueCapacityMultiplier` (`scheduler/capacity.ts:113`) is therefore invisible to the agent, and the committed test `tests/unit/entity-readiness/workers-farm-owner.test.ts` asserts `owner.capacityMultiplier === 1`. `rg capacityMultiplier src/` finds one hit (the type only). | In `buildObservation` owner block add `capacityMultiplier: fatigueCapacityMultiplier(state.extendedSystems?.wellbeing)` (import from `scheduler/capacity.ts`). Regression positive: rested opening observation returns `capacityMultiplier: 1`; fatigued state returns <1. Regression negative: an absent wellbeing seam must yield `1`, and a caller-supplied `capacityMultiplier` argument must be ignored. |
| F-02 | Medium | Night-phase owner work-order hours are dropped. `advanceOwnerWellbeingTick` (`engine/labor-system.ts:410-422`) reads `hoursByOperator.get(ORG_OWNER_ID)` only when `clock.phase !== 'night'`; at Night it uses pre-existing `workedHoursToday` and resets it to `0`. A work order that runs through Night (with lights, `nightLights`) accrues its 2 h `HOURS_PER_ORDER_PHASE_TICK` in `hoursByOperator` but it is never added. | In `advanceOwnerWellbeingTick` add `hoursByOperator.get(ORG_OWNER_ID) ?? 0` to the Night `hoursWorked` (clamped to 24) before resetting `workedHoursToday`. Positive: an active owner order at Night raises fatigue the next morning; negative: an idle Night leaves fatigue unchanged. |
| F-03 | Low | `advanceOwnerWellbeing` accepts `nightHours` (`wellbeing-system.ts:43,66-75,91-92`) but no production caller supplies it; `advanceOwnerWellbeingTick` passes only `{ header, restDay, distress }`. Owner Night work carries no separate night-hour fatigue/sleep-debt debit. | Pass the Night `workedHoursToday` as `nightHours` from `advanceOwnerWellbeingTick` (or derive it from the Night phase order hours once F-02 is fixed). Positive: Night work raises fatigue >=+4 per night hour; negative: daytime-only work leaves the `nightHours` debit at 0. |
| F-04 | Medium | The shared operator daily-hours seam excludes the owner: `recordOperatorHoursWorked` returns early for `operatorId === 'W-owner'` (`labor.ts:613-616`), so `operatorHoursWorkedOnDay`/`workerWithinDailyShiftCap` return 0/`shiftHours*1.5` never apply to owner work. Owner hours live only in `wellbeing.workedHoursToday`, which has no 1.5x band. | Either write owner hours into the shared seam (and read `wellbeing.workedHoursToday` inside `operatorHoursWorkedOnDay` for `ORG_OWNER_ID`) or make `ownerHoursForState` read the shared seam. Positive: the owner's `workerWithinDailyShiftCap` reflects the same `workedHoursToday` the scheduler reads; negative: hired hands' seam behavior is unchanged. |
| F-05 | Medium | Split daily owner caps: sustainable 10 (`SUSTAINABLE_DAILY_HOURS`, `ownerHoursForState.ownerHoursBudget`), work-order activation cap 12 (`OWNER_OPERATOR_BANDS.maxHoursPerDay`, `registry-work-order-activation.ts:348-361`), Night overtime band 18 (`availableOperatorIds`, `scheduler/index.ts:2007-2018`), direct-tool gates at 16 (`structures.ts:690-708`, `storage.ts:523-556`, `machinery.ts:1090`, `info-advice.ts:532`), and un-gated clamps at 24 (`machinery-logistics.ts:316-321`, `scheduler-verification.ts:64-66`, `engine/market-advice.ts:198-219`). The 12 h cap is not re-checked per tick, so an already-active owner order can push the day past 12 h. | One published `OWNER_OPERATOR_BANDS.maxHoursPerDay` gate applied in every owner-hour writer, plus a per-tick scheduler check on `availableOperatorIds`/dispatch. Positive: a 12 h-day refuses the next owner action (`OWNER_HOURS_EXCEEDED`); negative: a 10 h day still binds and enters the overtime band documented for 12-18 h. |
| F-06 | Medium | `herd_work` bypasses owner qualification, fatigue and hours gates. `activateOperationWorkOrder` early-returns for `herd_work` (`registry-work-order-activation.ts:185-207`) into `herd-work.ts#activateHerdWorkOrder` (`herd-work.ts:477-531`), which checks only operator existence and busy; it never calls `operatorQualifiedForOperation`, never tests `wellbeing.fatigue >= 90`, and never tests `ownerHoursAfterBinding <= 12`. | Route `herd_work` activation through the same owner-band/fatigue/qualification gate as machine orders before calling `activateHerdWorkOrder`. Positive: an exhausted owner is refused `herd_work` activation; negative: an available owner still activates the muster. |
| F-07 | Low | `operatorQualifiedForOperation` owner branch tests `fatigue >= 90` only (`scheduler/index.ts:282-297`), while work-order activation tests `fatigue >= 90 \|\| ownerWellbeingScore < 30` (`registry-work-order-activation.ts:341-345`). A critically strained owner can be kept on an order by dispatch after activation would refuse. | Share one owner-availability predicate (wellbeing score + fatigue) between `operatorQualifiedForOperation` and activation. Positive: score < 30 pauses the owner's active order; negative: a rested owner passes both. |
| F-08 | Low | `workerSkillFactor` returns neutral `1` for `W-owner` because the owner is not in `labour.workers` (`workforce.ts:1342-1361`; called at `crop-completion-harvest.ts:1464`). Hired workers get the fatigue debit and skill bonus; the owner's harvest settlement never does. | Read `extendedSystems.wellbeing.fatigue` for `ORG_OWNER_ID` inside `workerSkillFactor` (and apply the same fatigue debit). Positive: a fatigued owner's harvest settles a lower value factor; negative: a rested owner remains exactly 1. |
| F-09 | Low | The zero-wage guarantee is caller-side. `OWNER_LABOR_COST_CENTS_PER_HOUR = 0`, `ownerLaborCostCents`, `ownerWorkOutcome` (`labor.ts:532,670,678`) have no production wage consumer; `settleWorkerPay` (`labor.ts:402-459`) has no owner guard; only the dedicated `worker.id === ORG_OWNER_ID` branch in `advanceOwnerWellbeingTick` (`labor-system.ts:735-741`) prevents paying an owner row. | Add a guard in `settleWorkerPay` (return zero release for `ORG_OWNER_ID`) or assert in the type/invariant that `W-owner` cannot be an employed `WorkerState` (see F-10). Positive: calling `settleWorkerPay` on a W-owner row returns `amountCents: 0`; negative: hired rows still settle once. |
| F-10 | Low | `assertOrgHierarchy` rejects only an **employed** `W-owner` WorkerState (`delegation.ts:149-156`); a non-employed `W-owner` row passes, and `assertLabourWorkers` (`invariants-foundation.ts:406-443`) accepts the id. No production tool creates it (`hire_worker` reserves the id, `delegation.ts:345-353`), so the gap is latent. | Reject any `W-owner` WorkerState regardless of `employed` in `assertOrgHierarchy` or at the invite boundary. Positive: any W-owner row throws; negative: `labour: undefined` opening still passes. |
| F-11 | Low | A solo owner cannot use one-off chores: `assign_task` is gated on `externalLaborAllowed && state.labour?.workers.some(employed)` (`registry/labor.ts:1136-1138`) and chore hours only iterate `labour.workers` (`task-assignments.ts:658-671`). Owner work remains via work orders, herd work and direct owner-hour tools. | Either expose an `assign_task` owner branch (admit `W-owner`, write `wellbeing.workedHoursToday`, skip pay) or document that owner-only farms have no one-off chore path. Positive: a solo owner can book a `ditch_mowing` chore against `workedHoursToday`; negative: a hired hand still gets pay/fatigue through the existing path. |
| F-12 | Low | The audit anchors `rollInjury` (`labor-system.ts:246`), `rollWorkerIllness` (`345`) and `runNightDomainPasses` (`551`) are module-private, but `lat.md/community-welfare.md` and `lat.md/machinery-labor.md` cite them as `src/...ts#symbol`. Anchor resolves by declaration but the symbols are not importable. | Export the three symbols (or change the doc anchors to the exported `createLaborSystem`/`injuryRiskFor`). Positive: `import { rollInjury }` type-checks; negative: no runtime change. |
| F-13 | Low | `configure_machine` switch-time is charged to hired workers only (`machinery-configure.ts:795-820`); with the owner bound to the order the switch hours are not added to `wellbeing.workedHoursToday`, and the configure path never calls `operatorQualifiedForOperation`. The claim that machine configuration uses scheduler qualification rules is not met. | Charge `workedHoursToday` when `boundOrder.operatorId === 'W-owner'` and consult the scheduler qualification gate before switching a bound order. Positive: owner switch time raises `workedHoursToday`; negative: yard-preview configuration charges no owner hours. |
| F-14 | Low | `delegateWorkOrder` (`delegation.ts:845-900`) itself checks only fatigue >= 90, injury and illness; `timeOffDays`, shift cap and qualification come from the optional `isQualified` callback which the registry supplies (`tools/registry/delegation.ts:297-301`). A direct engine caller can delegate to a hand on approved leave. | Call `workerAvailable` / `workerWithinDailyShiftCap` inside `delegateWorkOrder` rather than relying on the callback. Positive: a hand on approved leave is refused `OPERATOR_EXHAUSTED`; negative: a rested qualified hand delegates. |

## Prior/open caveat resolution (current source)

The prompt's post-remediation notes list OWN-01..OWN-06 as still open in the prior audit.
Re-checked on the current tree:

- **OWN-01 (owner is not a persisted WorkerState)** — still true by design:
  `FarmState.labour` is absent in `buildStartingState` (`engine/scenario.ts`), owner hours/fatigue
  live in `extendedSystems.wellbeing`, `assertOrgHierarchy` rejects an employed `W-owner`
  row (`delegation.ts:149-156`), and `workerAvailable` takes a `WorkerState` and never governs
  the owner. Open caveat confirmed; see F-10.
- **OWN-02 (Night owner hours)** — still open. `advanceOwnerWellbeingTick` ignores
  `hoursByOperator` at Night; see F-02 (and F-03 for `nightHours`).
- **OWN-03 (hire-cap conflation)** — still present: `hire_worker` reuses
  `OWNER_SPAN_OF_CONTROL` (10) as the total employed-hand headcount cap
  (`registry/labor.ts:349-354`), while `spanFor` also uses it as the owner's direct-report
  span. This is a semantic conflation (not a broken gate); report as the caveat, no new
  finding id.
- **OWN-04 (neutral owner skill factor)** — still open; see F-08.
- **OWN-05 (split daily caps)** — still open; see F-04 and F-05.
- **OWN-06 (caller-side no-wage guarantee)** — still open; see F-09.

## Resolved / already admitted (do not re-report as open)

- Per-role wage bands, overtime multiplier, `orderHours = 0` at Night for hires, named-lessor
  standing in NAV, supplier/buyer standing, certification gates: present in source.
- `fatigueCapacityMultiplier` is the live owner capacity authority (`capacity.ts:113,414,484`);
  `ownerCapacityMultiplier` no longer exists.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend (`workforce.ts:71,1039`);
  `regulatorStandingView` is published (`observe-views.ts:8843`).
- Certification gates for hired hands resolve to a real branch in
  `operatorQualifiedForOperation` and `attemptCertification`/`trainWorker` reject the owner
  (not in `labour.workers`).

## Implementation status

Re-verified against the current tree on 2027-01-02 after implementation. Every finding
below is either **Implemented and verified** (with the regression test / probe named) or
**Blocked** (none are blocked).

Regression suite: `tests/unit/entity-readiness/workers-farm-owner.test.ts`
(25 tests, all green: `bun test tests/unit/entity-readiness/workers-farm-owner.test.ts`).

| Id | Sev | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` — `buildObservation` owner block now emits `capacityMultiplier: fatigueCapacityMultiplier(state.extendedSystems?.wellbeing)` (import added from `./scheduler/capacity.ts`). | `workers-farm-owner.test.ts` — `FO-05 owner view in default observation` (rested → 1) and `FO-08 observation exposes the owner capacity multiplier` (fatigue 90 → < 1). |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/labor-system.ts` — `advanceOwnerWellbeingTick` folds the Night tick's `hoursByOperator.get(ORG_OWNER_ID)` into `hoursWorked` before the daily reset (clamped to 24). | `FO-09 Night owner hours are accrued and debited > a Night work order raises owner fatigue the next morning` (fatigue ≥ 8, `workedHoursToday` reset to 0). |
| F-03 | Low | Implemented and verified | `src/farmbench/engine/labor-system.ts` — `advanceOwnerWellbeingTick` passes `nightHours` (Night tick hours + deferred hours) into `advanceOwnerWellbeing`. | `FO-09 ... a Night work order raises owner fatigue...` (night debit ≥ 4/h) and `FO-09 ... an idle Night applies no night-work debit`. |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/labor.ts` — `operatorHoursWorkedOnDay` reads `wellbeing.workedHoursToday` for `'W-owner'` (same-day guard); `recordOperatorHoursWorked` still refuses the owner write with a comment explaining the single-writer seam. | `FO-10 shared daily-hours reader sees owner hours > operatorHoursWorkedOnDay returns the wellbeing counter on the same day` (8 today, 0 on another day). `tests/unit/entity-readiness/workers-logistics-driver.test.ts` hand assertions unchanged (not run in this pass; no hand-path change). |
| F-05 | Medium | Implemented and verified | Earlier workers already routed every owner-hour writer through `ownerDailyHourCeiling()` (`OWNER_OPERATOR_BANDS.maxHoursPerDay`) and the scheduler's `availableOperatorIds` re-checks `ownerHoursAfterBinding <= ownerHoursCap` per tick (`scheduler/index.ts`). This pass added the missing gate to `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts`, `OWNER_HOURS_EXCEEDED`). Remaining 24 h clamp is `priceMissingRecord`, a mandatory inspection rework (not a booking) — documented in verification. | `FO-02 catalog-derived owner hours band > a binding past the cap is projected and rejected without minting cash`; `FO-11 ... a full owner day refuses the muster with OWNER_HOURS_EXCEEDED`. |
| F-06 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-activation.ts` — new shared `ownerActivationRefusal` (wellbeing score + fatigue ≥ 90, then `OWNER_HOURS_EXCEEDED`) now called in the `herd_work` branch before `activateHerdWorkOrder`, and reused by the machine-order path. | `FO-11 herd_work activation honours the owner gates` — exhausted owner → `OPERATOR_EXHAUSTED`; 12 h day → `OWNER_HOURS_EXCEEDED`; rested owner → OK. |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` — `operatorQualifiedForOperation` owner branch now also rejects `ownerWellbeingScore < 30` (same predicate as activation). | `FO-12 dispatch pauses a critically strained owner`. |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/workforce.ts` — `workerSkillFactor` reads `extendedSystems.wellbeing.fatigue` for `'W-owner'` and applies the same capped fatigue debit (rested = exactly 1). | `FO-13 owner harvest settlement reads owner fatigue`. |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/labor.ts` — `settleWorkerPay` returns `amountCents: 0, withheldCents: 0` for any `W-owner` row. | `FO-14 settleWorkerPay never pays a W-owner row`. |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/delegation.ts` — `assertOrgHierarchy` now rejects any `W-owner` WorkerState regardless of `employed`. | `FO-15 a non-employed W-owner row is rejected`. |
| F-11 | Low | Implemented and verified | `src/farmbench/tools/registry/labor.ts` — `assign_task` availability is `externalLaborAllowed(state)`; handler synthesizes an owner WorkerState (skill 1, shiftHours = `OWNER_OPERATOR_BANDS.maxHoursPerDay`, wage 0), skips the `labour.workers` update and pay, and charges `wellbeing.workedHoursToday`. `src/farmbench/engine/task-assignments.ts` — `noShowProbFor` returns 0 for `W-owner` (owner is on site). | `FO-16 solo owner can take a one-off chore` (ditch_mowing OK, payCents 0, workedHoursToday > 0, labour still undefined). |
| F-12 | Low | Implemented and verified | `src/farmbench/engine/labor-system.ts` — `runNightDomainPasses` exported (earlier worker already exported `rollInjury` and `rollWorkerIllness`). | `FO-17 Night labour helpers are importable`. |
| F-13 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery-configure.ts` — a bound owner order must pass `operatorQualifiedForOperation` before the switch (`OPERATOR_EXHAUSTED`), and the switch hours are charged to `wellbeing.workedHoursToday` (reported as `switchLabour.workerId: W-owner`, pay 0). | `FO-18 configure_machine charges owner switch time and gates it` (OK → 0.5 h charged; exhausted → `OPERATOR_EXHAUSTED`). |
| F-14 | Low | Implemented and verified | `src/farmbench/engine/delegation.ts` — `delegateWorkOrder` now calls `workerAvailable` + `workerWithinDailyShiftCap` itself instead of trusting the optional `isQualified` callback. | `FO-19 delegateWorkOrder refuses a hand on approved leave` (returns `OPERATOR_EXHAUSTED`, reason `worker is on approved leave`). |

### Intentional behaviour changes

- `assign_task` is no longer hidden before the first hire: a solo owner can now book
  one-off chores, charged to `wellbeing.workedHoursToday` with zero pay.
- A bound owner's `configure_machine` switch is now refused when the owner fails dispatch
  qualification (fatigue ≥ 90 or wellbeing score < 30).
- `calibrate_equipment` with the owner now refuses with `OWNER_HOURS_EXCEEDED` when the
  published 12 h band would be overrun.
- The generated tool reference under `docs/reference/tools/` was refreshed
  (`bun run docs:tools`) because the `assign_task` description changed.

### Remaining / documented limits

- `scheduler-verification.ts#priceMissingRecord` still clamps the mandatory inspection
  rework hours at 24 h rather than the 12 h band: it is an imposed rework penalty, not a
  discretionary owner booking, so it is intentionally not gated.
- Golden/reference artifacts were not regenerated (per run instructions); the owner-only
  observation now carries an extra field (`owner.capacityMultiplier`), so any golden
  observation/snapshot hash that includes the `owner` block will differ.
  Durable-state views and public dispatcher probes were not re-run.
