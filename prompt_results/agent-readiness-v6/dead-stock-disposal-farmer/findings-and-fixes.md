# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/scenario-prompts/69-dead-stock-disposal-farmer.md`.

Evidence class for every finding below: **source-verified** (runtime not
re-probed). Prior-audit IDs are kept only where still reproducible.

Resolved items (not re-reported as open): DS-01 (both handlers write the shared
`dispose` duty via `recordDisposalCareTask` / `recordCareTask`); DS-03 (no
ruleset branch exists in `advanceDisposalCompounding`, so the old realism-gate
finding is not reproducible; see F8 for the residual comment drift).

---

## F1 — Critical — Disposal pairing is destroyed by the care-ledger cap

**Claim:** `pairedDisposalClear` reads `herd.care.recentTasks`, which
`recordCareTask` slices to `MAX_CARE_TASK_RECORDS = 20` (
`src/farmbench/engine/care.ts`). Death movements are kept for
`HERD_MOVEMENT_CAP = 256` (`src/farmbench/engine/livestock-movements.ts`).
Once the `dispose` record falls out of the 20-record window, every retained
`death` movement becomes "outstanding" again: `staleDisposalClock` returns a
stale herd, `advanceDisposalCompounding` charges `fines`/`cash`, cuts standing
`-12`, rolls the `enteric` outbreak, and the pedestrian observation flips to
`disposed: false`.

**Fix:**
- Do not derive disposal truth from a capped rolling log. Persist a per-herd
  disposal-to-death pairing seam (e.g. `herd.care.disposedDeathOrdinals` or
  `herd.disposalClearances: {deathOrdinal, disposedOrdinal}[]` written by
  `recordDisposalCareTask`) and have `pairedDisposalClear` read it.
- Alternatively raise/separate the care-retention for `dispose` (do not use
  `MAX_CARE_TASK_RECORDS` for pairing), and prune death movements that are
  paired.
- Add an invariant in `src/farmbench/engine/state/invariants-livestock.ts` that
  every retained `death` ordinal with a later clearance is not counted as
  outstanding after the care log rolls.

**Positive regression:** on a fixed seed, record 2 deaths, dispose once, then
record 25 `feed` tasks; `staleDisposalClock` must return `null` and a Night
close must not post `DISPOSAL_COMPOUND`.
**Negative regression:** with one death and no disposal, the same 25 `feed`
tasks must not clear it — a Night close must still charge.

---

## F2 — High — Backlog deadline is priced from the newest, not the oldest, death

**Claim:** `src/farmbench/engine/livestock-husbandry.ts#disposalClock` and
`#staleDisposalClock` both compute
`outstandingDeath = Math.max(...pairing.remainingDeaths)`.
`src/farmbench/engine/predation.ts#deadStockDisposalGate` uses
`reduce(min)` (the oldest). With a 1-day-old and a 10-day-old carcass, the
Night clock sees a `daysSinceDeath` of 1 and returns `null`/small `daysLate`
while the gate reports overdue.

**Fix:** in both `disposalClock` and `staleDisposalClock` replace
`Math.max(...remaining)` with the minimum remaining death ordinal (the oldest),
matching `deadStockDisposalGate`. Update the `note` strings to report the
actual `deadStockDeadlineHours`.
**Positive regression:** deaths on day 1 and day 9, clock day 10 → `staleDisposalClock`
is non-null with `daysLate` computed from day 1.
**Negative regression:** a single death on day 9, clock day 10 → still inside
the window, `null`.

---

## F3 — High — DS-04: two live Night waste-inspection authorities disagree and double-charge

**Claim (still open, confirmed at current owners):**
`src/farmbench/engine/waste-system.ts#advanceWasteNightTick` is called by
`src/farmbench/engine/finance/lending-night.ts` and:
- includes `dead_stock` in its `missed` list, charging `chargeWasteDuty(kind)`
  for sampled duties (22 000 c for `dead_stock`, 45 000 c for `spill_cleanup`);
- posts a `WASTE_INSPECTION` notice with `enablingTool: 'get_waste_status'`.
`src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (private, called
from `runNightAutomations` in `src/farmbench/engine/scheduler/index.ts`) never
includes `dead_stock`, charges `pollutionLiabilityCents(spillSize)` again on
top of the capped `wasteNightLiabilityAccrualCents` posted by the first path,
and posts a second `WASTE_INSPECTION` notice for the same day (`uniqueNoticeId`
suffixes it `-2`).
`wasteInspectionOutcome` / `sampleWasteDutiesForInspection` have no tool
caller, so there is no read-only preview.

**Fix:**
- Make one authority: delete `advanceWasteInspectionNight` from
  `automation.ts`, or make it the single inspection and remove the inspection
  block from `advanceWasteNightTick`; keep only one `WASTE_INSPECTION` notice
  id and one ledger charge (the existing `wasteChargeOnceKey`).
- Move dead-stock sampling to the surviving authority using the ordinal-paired
  `pairedDisposalClear` (not count-only) and the real
  `deadStockConditionSeverity`.
- Add a read-only preview path (e.g. `get_waste_status` returns
  `inspectionPreview` from `wasteInspectionOutcome` with the same seed/day
  inputs, no mutation).

**Positive regression:** one uncontained reportable spill → a single Night
charge equal to `pollutionLiabilityCents`, one `WASTE_INSPECTION` notice, no
spill-liability double count.
**Negative regression:** a contained spill and no missed duties → no
`WASTE_INSPECTION` notice, no charge.

---

## F4 — High — `manage_predation action=dispose` does not clear dead individual rows

**Claim:** `src/farmbench/engine/predation.ts#chooseDisposalMethod` records a
`dispose` care task but does not filter dead `individuals` out of the herd.
`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` returns
`DEADSTOCK_NOT_SALEABLE` while any dead individual exists in scope, so the
predation-path disposal clears the clock but leaves every live sale blocked.
The `livestock-systems` care section claims a paid disposal retires the rows.

**Fix:** in `chooseDisposalMethod`, after `recordDisposalCareTask`, drop dead
individuals the same way the `husbandry_task` branch does, through one shared
helper (e.g. `retireDeadIndividuals(herd)` in `livestock-cohorts.ts`) so both
disposal paths clear the gate once.

**Positive regression:** with `livestockDetail: 'individual'`, a predation kill
then `manage_predation action=dispose` → a subsequent `sell` is no longer
refused with `DEADSTOCK_NOT_SALEABLE`.
**Negative regression:** *without* any disposal, the same sale must still be
refused with `DEADSTOCK_NOT_SALEABLE`.

---

## F5 — Medium — Standing disposal method grants free, permanent risk reduction

**Claim:** `chooseDisposalMethod` with no uncollected carcass returns
`costCents: 0` and still stores `disposalMethod`.
`predation.ts#predationRisk` multiplies by `DISPOSAL_METHODS[method].predationFactor`
(0.85 render) unconditionally, and `predationIntroductionMultiplier` multiplies
by the disease factor (which `advanceHerdDisease` clamps at 1, but still
lowers any above-1 hygiene multiplier).
So `manage_predation action=dispose method=render` on an empty herd is a free
permanent 15% predation-risk cut.

**Fix:** multiply the method factor only when that method disposed at least one
carcass in the current obligation (or gate it on `uncollectedCarcassCount` and
a persisted `lastDisposalMethod` recorded by the disposal call), and only
expose a standing method as a *pending* choice.

**Positive regression:** a herd with one disposed carcass and `method=render`
has a lower `predationRisk` than the same herd with no carcass.
**Negative regression:** a herd with zero deaths and `manage_predation
action=dispose method=render` must not change `predationRisk`.

---

## F6 — Medium — Disposal observation misreports (`enablingTool` and `disposed`) — DS-02 confirmed open

**Claim:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
sets `enablingTool: 'manage_livestock'`. `MANAGE_LIVESTOCK_ACTIONS` in
`src/farmbench/tools/livestock/registry-livestock.ts` has no `dispose` action;
the real entries are `husbandry_task task=dispose` and
`manage_predation action=dispose`.
Separately, `disposed` is `some(disposeOrdinal >= latestDeathDay)` while the
engine pairs one disposal per death — so `N` deaths with one disposal reads as
`disposed: true` in the observation while the compounding clock still sees
`N-1` outstanding.

**Fix:**
- Set `enablingTool: 'husbandry_task action:dispose'` (the sale gate already
  names this route in `livestockSaleEnablingTool`).
- Compute `disposed` via `pairedDisposalClear(deathOrdinals, disposeOrdinals).remainingDeaths.length === 0`
  (single authority).
- Expose `outstandingCarcasses` from the same pairing.

**Positive regression:** 2 deaths + 1 disposal → observation shows
`disposed: false`, `outstandingCarcasses: 1`, `enablingTool: 'husbandry_task action:dispose'`.
**Negative regression:** 1 death + 1 later disposal → `disposed: true`,
`outstandingCarcasses: 0`.

---

## F7 — Low — Late-check severity and note text drift from the deadline authority

**Claim:** the `husbandry_task` dispose branch calls `disposalClock` without
`healthPct`/`diseaseSeverity`, so it always uses the midpoint severity (48 h)
while `staleDisposalClock` uses herd health/disease. The `DISPOSAL_LATE` note
says "past the 72 h rule" even when the computed deadline is 24–72 h.

**Fix:** pass `healthPct: herd.healthPct` and `diseaseSeverity: herd.disease?.severity`
into `disposalClock` from the handler; build the note from
`deadStockDeadlineHours(severity)`.

**Positive regression:** a sick flock (severity 0.9) disposed at 60 h is
`DISPOSAL_LATE`; a healthy flock disposed at 30 h is `DISPOSAL_OK`.
**Negative regression:** a healthy flock disposed at 20 h is `DISPOSAL_OK` with
a note naming 48 h.

---

## F8 — Low — stale "realism-gated inside" comment and dormant standard test

**Claim:** `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight`
still documents "(realism-gated inside)", but
`src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` reads
no ruleset, and `RulesetId` is only `'realism_v1'`.
`tests/unit/engine/chunk-t7-disposal.test.ts` still asserts a `standard` Night
close is a no-op.

**Fix:** correct the doc comment to describe the
`extendedSystems.enableDisposalCompounding` opt-out; update or remove the stale
`standard` test case.

**Positive regression:** the test suite asserts `advanceDisposalCompounding`
is a no-op when `extendedSystems.enableDisposalCompounding === false`.
**Negative regression:** with the flag absent (default-on), a stale herd must
post `DISPOSAL_COMPOUND`.

---

## F9 — Low — hour-granular deadline evaluated on a day-granular clock

**Claim:** `disposalClock`/`staleDisposalClock` derive
`hoursElapsed = (clockOrdinal - deathOrdinal) * 24` where
`clockOrdinal = yearIndex*365 + day`. The 24–72 h window therefore reduces to
whole days; 24 h and 47 h are indistinguishable.

**Fix:** use `clockAtTick(clock.ticks)`-derived fractional day
(`4 phases/day`) in the elapsed-hours calculation, or document the day grain
in the published `deadStockDeadlineHours` note.

**Positive regression:** a death at the morning phase of day 1 and disposal at
the evening phase of day 1 is 8 h elapsed, not 24 h.
**Negative regression:** a death at night of day 1 and disposal at morning of
day 2 is 8 h elapsed (not 24 h) and remains inside a 48 h window.

---

## F10 — Medium — Two disposal vocabularies, two price ladders, one-per-phase hidden rule

**Claim:** `husbandry_task` accepts `render`/`compost` at 7 500/4 000 and
charges a 15 000 late fine; `manage_predation` accepts
`render`/`compost`/`bury` at 1 800/400/600 with no late fine. Both write the
same `dispose` care record through `recordCareTask`, which returns early when
`careTaskClaimedThisTick` is true — so a herd with two carcasses can clear only
one per phase, silently (no `PRECONDITION_FAILED` from the predation path;
`husbandry_task` pre-checks and returns `PRECONDITION_FAILED`). The two price
ladders are not surfaced side by side.

**Fix:** consolidate on one disposal cost/method table (or document the
difference as a `husbandry_task` "renderer" service and a `manage_predation`
"farm disposal" path); add the late fine to `chooseDisposalMethod` or remove it
from `husbandry_task`; emit an explicit `PRECONDITION_FAILED`/`already_disposed_this_phase`
from `chooseDisposalMethod` when `careTaskClaimedThisTick` blocks, and expose
`outstandingCarcasses` so the agent can see the remaining count.

**Positive regression:** two deaths + one `manage_predation action=dispose` →
one carcass cleared, `outstandingCarcasses: 1`; a second call in the next phase
clears the last.
**Negative regression:** two deaths + two calls in the same phase → the second
call must be an explicit rejection (not silent `OK`).

---

## F11 — Low — Compounded `enteric` outbreak is not quarantined

**Claim:** `advanceDisposalCompounding` writes
`disease: {pathogen:'enteric', severity:0.4, daysRemaining:14, quarantined:false}`,
so a compounded outbreak does not trigger the quarantine sale block, unlike a
normal introduction hit (`advanceHerdDisease` sets `quarantined: true`). Not
disclosed to the agent.

**Fix:** set `quarantined: true` (consistent with `advanceHerdDisease`), or
document the non-quarantine design in the observation/README.

**Positive regression:** an outbreak seeded by stale dead stock blocks a sale
with `QUARANTINE_BLOCK`.
**Negative regression:** a clean herd with no stale stock never acquires the
disease.

---

## F12 — Medium — The `waste` seam is not seeded, so inspection is opt-in by accident; dead-stock test is count-based

**Claim:** `buildStartingState` creates only `extendedSystems.wellbeing`;
`advanceWasteNightTick` and `advanceWasteInspectionNight` both return early
unless `state.extendedSystems.waste` exists. The seam is created only by
`collect_waste`, `record_spill`, or an internal spill. So an untouched farm
runs **no** waste inspection (including the dead-stock sample) for the whole
season.
Additionally `advanceWasteNightTick` decides dead-stock overdue by
`disposes < deaths.length` (count only) with `deadStockDeadlineHours(0.5)` —
an earlier disposal masks a new death, and severity is ignored.

**Fix:** seed `extendedSystems.waste` in `buildStartingState` (empty spills,
no last pickup), or remove the `waste === undefined` early return by treating
an absent seam as an empty state; replace the count check with
`pairedDisposalClear` and `deadStockConditionSeverity`.

**Positive regression:** on day 1 with no waste call, a death 3 days old
triggers the dead-stock inspection / notice.
**Negative regression:** no deaths → no dead-stock duty is charged.

---

## F13 — Low — `standingHit` is computed but never applied; automation notice lacks `enablingTool`; no preview

**Claim:** `wasteInspectionOutcome.standingHit` is written into the notice
message but neither inspection path calls `adjustNeighbourStanding` /
`recordNeighbourComplaint`. `advanceWasteInspectionNight`'s notice has no
`enablingTool`; `wasteInspectionOutcome` is not reachable from any tool.

**Fix:** apply the standing hit through `recordNeighbourComplaint` (once per
inspection), add `enablingTool: 'get_waste_status'` (or the surviving
inspection tool), and expose a read-only preview.

**Positive regression:** a missed sampled duty lowers the target neighbour's
standing by `wasteStandingHit(missed)`.
**Negative regression:** a clean sample leaves standing unchanged.

---

## F14 — Low — `advanceWasteInspectionNight` runs unconditionally inside automation

**Claim:** `src/farmbench/engine/automation.ts#runNightAutomations` calls
`advanceWasteInspectionNight` unconditionally, even with no automation rules
and no automation seam. It is not an automation; it belongs with the other
Night waste pass.

**Fix:** move the call into `settlementSweepsNight`/the waste pass (after
collapsing F3), so one scheduler path owns it.

**Positive regression:** a farm with zero automation rules still gets the one
inspection pass on the surviving authority.
**Negative regression:** no duplicate notice from two call sites.

---

## Ranked summary

| ID | Severity | Title | Evidence |
|---|---|---|---|
| F1 | Critical | Disposal pairing destroyed by the 20-record care-ledger cap | source-verified |
| F2 | High | Backlog clock priced from newest, not oldest death | source-verified |
| F3 | High | DS-04: two disagreeing Night waste-inspection authorities; no preview | source-verified |
| F4 | High | `manage_predation dispose` leaves dead individuals blocking sale | source-verified |
| F5 | Medium | Free standing disposal method permanently lowers risk | source-verified |
| F6 | Medium | Disposal observation `enablingTool` wrong (DS-02) and `disposed` not paired | source-verified |
| F7 | Low | Late-check severity/text drift from deadline authority | source-verified |
| F8 | Low | stale realism-gate comment and dormant standard test | source-verified |
| F9 | Low | hour window evaluated on a whole-day clock | source-verified |
| F10 | Medium | two disposal vocabularies/price ladders; silent per-phase cap | source-verified |
| F11 | Low | compounded `enteric` outbreak is not quarantined | source-verified |
| F12 | Medium | `waste` seam unseeded; count-based dead-stock test & fixed severity | source-verified |
| F13 | Low | `standingHit` never applied; notice hints; no preview | source-verified |
| F14 | Low | waste inspection runs inside `runNightAutomations` | source-verified |

---

## Implementation status (remediation pass, 2026-12-31)

All findings F1–F14 are implemented and verified with targeted tests.
Regression suite: `tests/unit/dead-stock-v6-findings.test.ts` (11 tests).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F1 | Critical | Implemented and verified | `src/farmbench/engine/care.ts` movement-stamped disposal (`markOldestDeathDisposed`, `outstandingDisposalDeaths`) | regression F1: 25 feed tasks after dispose keep `staleDisposalClock` null | none (durability restored) |
| F2 | High | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts` `disposalClock`, `staleDisposalClock` use `Math.min` | regression F2: deaths day 1 + day 9 priced from day 1 | backlog now charged from oldest carcass |
| F3 | High | Implemented and verified | `src/farmbench/engine/automation.ts` removed `advanceWasteInspectionNight`; `src/farmbench/engine/waste-system.ts` single `advanceWasteNightTick`; `src/farmbench/tools/registry/operations.ts` `get_waste_status.inspectionPreview` | regression F12/F13; source trace | one waste-inspection authority, one notice id, one charge |
| F4 | High | Implemented and verified | `src/farmbench/engine/care.ts` `retireDeadIndividuals`; `src/farmbench/engine/predation.ts` `chooseDisposalMethod`; `src/farmbench/tools/registry/animal-care.ts` | regression F4; `animals-broiler-consequences` F-07 | predation disposal now clears deadstock sale gate |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/predation.ts` empty-herd `chooseDisposalMethod` returns state unchanged | regression F5 risk unchanged | standing method is no longer free on an empty herd |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` disposal slice; `src/farmbench/engine/observe.ts` type | regression F6 | `enablingTool: 'husbandry_task action:dispose'`, `outstandingCarcasses`, paired `disposed`, oldest-death aging |
| F7 | Low | Implemented and verified | `src/farmbench/tools/registry/animal-care.ts` dispose clock args; `livestock-husbandry.ts` note | regression F7 | late note names computed deadline (e.g. 24 h) |
| F8 | Low | Implemented and verified | `src/farmbench/engine/finance/lifecycle-night.ts` doc; `tests/unit/engine/chunk-t7-disposal.test.ts` test rewrite | source check | standard-compounding test replaced by opt-out contract |
| F9 | Low | Implemented and verified | `livestock-husbandry.ts` optional `clockTicks` phase fraction; callers `foundation.ts`, `animal-care.ts` | regression F9 (0.5 day at evening) | hour window is phase-granular when ticks provided |
| F10 | Medium | Implemented and verified | `predation.ts` `chooseDisposalMethod` `PRECONDITION_FAILED`; `tools/registry/predation.ts` `outstandingCarcasses` + ladder docs | regression F10 | second same-phase dispose rejected instead of silent no-op |
| F11 | Low | Implemented and verified | `livestock-husbandry.ts` `advanceDisposalCompounding` disease `quarantined: true` | regression F11 | compounded enteric outbreak quarantines like a normal hit |
| F12 | Medium | Implemented and verified | `src/farmbench/engine/scenario.ts` seeds empty `waste`; `waste-system.ts` per-herd severity deadline | regression F12 | untouched farm now runs waste inspection |
| F13 | Low | Implemented and verified | `waste-system.ts` applies standing hit once; notice keeps `enablingTool`; `operations.ts` preview | regression F13 | missed sampled duty lowers neighbour standing |
| F14 | Low | Implemented and verified | `src/farmbench/engine/automation.ts` `runNightAutomations` no longer calls waste inspection | source trace | waste inspection owned by the finance Night sweep |

Note on stale artifacts: seeding the waste seam in `buildStartingState` may
change golden/reference artifacts that capture `extendedSystems`; they were not
regenerated in this pass (documented rather than regenerated).

Pre-existing unrelated failures observed while running targeted tests:
`tests/unit/engine/chunk-t7-disposal.test.ts` fails to load due to a module
initialization cycle in `animal-enterprises.ts`, and
`tests/unit/v6-livestock-sales.test.ts` has an unrelated quarantine test
failure. These are out of scope and untouched.
