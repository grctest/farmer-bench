# Cold-start machinery farmer — findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.
Ranked Critical / High / Medium / Low.

## F1 — [High] Profit lens is a one-phase condition proxy, not a 365-day season

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014`
  (`COLD_START_DRIVER_SPEC`), `:1961-2003` (`coldStartFleetTransform`).
- **Why:** `horizonDays` is 365 but `steps` is `[{ tool: 'end_phase' }]`. The "careful" arm is created by
  setting condition to >=95, `laidUp: true` and `winterDiesel: true`; the "control" arm is forced to <=35 and
  `outOfService`. The delta therefore measures a pre-stamped condition difference over one phase, not whether
  cold weather, wear and breakdowns reward readiness across a year.
- **Exact fix:** drive the full 365-day season (1,460 phase ticks, or the scripted farm-year runner) per arm and
  let `createMachinerySystem`'s cold exposure/wear/breakdown passes produce the arm difference. Keep the fleet
  transform only for the initial condition, and derive NAV from the resulting ledger and resale values.
- **Re-verified:** `COLD_START_DRIVER_SPEC.steps` is still one `end_phase` and `horizonDays` is 365
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014`) (source-verified). **Correction:** the
  "one-phase" characterisation is precise only for `coldStartDriverCounterfactual`
  (`:2064-2093`), which computes NAV immediately from the transformed state and never runs a phase at all.
  The priced lens path `runLensCounterfactual` does pass `horizonDays` to `runLifecycleDriver`
  (`src/farmbench/runner/scenario-library.ts:897-911`), and that driver advances 365 full days after the
  lens steps (`src/farmbench/runner/lifecycle-drivers.ts:1699-1721`,
  `src/farmbench/runner/phase-controller.ts:106-114`). The High defect is unchanged and is not the step
  count: both paths open with a pre-stamped condition (`>=95` vs `<=35`), `laidUp`/`winterDiesel` and a
  control arm forced `outOfService` with a workshop job (`:1961-2003`), so the delta is dominated by the
  transform rather than by cold weather, wear or breakdown rolls.
- **Positive regression:** a season where the exposed arm has no winter diesel and no lay-up ends with
  materially lower NAV and more repair cash than the laid-up arm, and the gap appears only after the freeze
  days, not on day 1.
- **Negative regression:** with a mild seed where no day is freezing, both arms finish within a noise band,
  proving the delta is caused by cold rather than the transform.

## F2 — [Medium] Cold-start breakdown uplift is skipped for no-tank machines outside the fuel regime

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery-system.ts:378-386` and `:441-448`.
- **Why:** `coldRisk` is computed for a machine with a tank, or for a `winterExposureEligible` machine via
  `sprayerWaterFreezeRisk` (`machinery.ts:1509-1511`). But the probability additions (`neglect`, `coldRisk`) run
  only inside `if (inRegime)`, where `inRegime = fuelTankL !== undefined || calibrationDays !== undefined`
  (`:384-386`). A tractor-fed implement with neither a tank nor calibration days can therefore compute a
  nonzero cold risk that never raises its breakdown hazard.
- **Exact fix:** move `probability += coldRisk; probability = Math.min(0.6, probability);` outside the
  `inRegime` block (keep the neglect uplift inside it), so any computed cold risk is applied.
- **Positive regression:** an eligible no-tank implement worked on a freezing night has a higher breakdown
  probability than the same implement on a warm night.
- **Negative regression:** a machine with `coldRisk === 0` (winter diesel) has an unchanged probability.
- **Re-verified:** `src/farmbench/engine/machinery-system.ts:378-386` (risk computed) and `:441-448`
  (uplift inside `if (inRegime)`) (source-verified). Note every purchased machine is stamped
  `winterExposureEligible: true` (`src/farmbench/tools/registry/machinery.ts:1158`), so the no-tank branch is
  the normal case for implements, not a rare one.

## F3 — [Medium] `get_machinery_status` hides water-freeze risk for machines without a fuel tank

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery.ts:741-748`.
- **Why:** `coldStartRiskPct` is returned as `null` whenever `fuelTankL === undefined`, even when
  `coldExposureApplicable` is true because `winterExposureEligible` is set. The agent is told the implement is
  cold-exposure applicable but is given no risk number for it.
- **Exact fix:** when `fuelTankL === undefined`, return
  `sprayerWaterFreezeRisk(freezing) * 100` if `winterExposureEligible === true`, else `null`.
- **Positive regression:** a stored sprayer in freezing weather reports `coldStartRiskPct: 25`.
- **Negative regression:** a non-eligible implement still reports `null`.
- **Re-verified:** `src/farmbench/tools/registry/machinery.ts:741-748` (only a defined `fuelTankL` yields a number) against `:723-725` (`coldExposureApplicable` includes `winterExposureEligible`) (source-verified).

## F4 — [Medium] No warm-up mitigation exists; only winter-grade refuel and lay-up

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts` (machinery tool set); no warm tool.
- **Why:** the audit stage asks whether the agent can "warm, refuel, or avoid cold starts". Refuel and lay-up
  exist, but there is no warm-up action anywhere in the tool registry, so one advertised mitigation is absent.
- **Exact fix:** either add a `warm_machine` action (phase-gated, short fuel/operator cost, clears a one-day
  cold-start refusal without changing `winterDiesel`) or explicitly document that winter-grade refuel is the
  only start mitigation.
- **Positive regression:** after a warm-up, a summer-diesel machine can start on a freezing day once.
- **Negative regression:** warm-up on a machine already holding winter diesel is refused or a no-op with no
  double charge.
- **Re-verified:** no warm/preheat handler exists under `src/farmbench` (`grep warm_machine|warm_up|warmUp|preheat|block_heater` returned nothing) (source-verified). `refuel` and `lay_up_machine`/`unlay_machine` do exist
  (`src/farmbench/tools/registry/machinery-logistics.ts:1394,1629`). The "document that refuel is the only mitigation" half of the fix is a docs change, not a code change.

## F5 — [Medium] A machine without a fuel tank can never be winterized, yet cold-start refusal keys on `winterDiesel`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/scheduler/machine-capability.ts:266-284`;
  `src/farmbench/tools/registry/machinery-logistics.ts:905,934,993`.
- **Why:** `winterDiesel` is only written by `refuel`, which requires a fuel tank. `machineCapabilityVerdict`
  refuses whenever `machine.winterDiesel !== true` and the season is freezing. A no-tank implement evaluated as
  the bound machine is permanently `COLD_START_REFUSED` in winter regardless of the tractor's fuel.
- **Exact fix:** apply the cold-start refusal only to machines with a fuel tank (or to the bound power unit),
  and let no-tank implements rely on the water-freeze exposure path.
- **Positive regression:** a winterized tractor can pull a no-tank implement on a freezing day.
- **Negative regression:** a tractor with summer diesel is still refused.
- **Re-verified:** `src/farmbench/engine/scheduler/machine-capability.ts:266-284` refuses on
  `winterDiesel !== true` regardless of tank presence; `winterDiesel` is written only by the `refuel` handler
  (`src/farmbench/tools/registry/machinery-logistics.ts:905,934,993`) (source-verified).

## F6 — [Low] Stale symbol-location references in the prompt/notes

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery.ts:181,1491`.
- **Why:** the prompt attributes `COLD_START_UPSET_PCT` and `COLD_WEAR_MULTIPLIER` to
  `machinery-system.ts`; both live in `machinery.ts`.
- **Exact fix:** update the prompt/reference to `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and
  `#COLD_WEAR_MULTIPLIER`.
- **Positive regression:** `lat`/symbol lookup resolves both names.
- **Negative regression:** none.
- **Re-verified:** `COLD_WEAR_MULTIPLIER` at `src/farmbench/engine/machinery.ts:181` and
  `COLD_START_UPSET_PCT` at `:1491`; the prompt's attribution to `machinery-system.ts` is stale
  (source-verified). Constraint: the fix is in `prompts/`, which this enhancement pass must not edit.

## F7 — [Low] Repeated cold exposure is bounded and decays, so neglect stops mattering after the first nights

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery.ts:1525-1542`;
  `src/farmbench/engine/machinery-system.ts:2574-2593`.
- **Why:** per-night loss is capped at 8 points, then multiplied by `max(0.1, 1/(1+count*0.25))`, so the
  marginal damage falls toward 10% of base. An agent that ignores the freeze loses a bounded amount, not an
  escalating failure.
- **Exact fix:** if escalating neglect is intended, remove the floor (or raise it) and/or let accumulated
  exposures raise breakdown probability; otherwise document the cap as deliberate.
- **Positive regression:** a machine left out for 20 freezing nights ends materially worse than one left out 3.
- **Negative regression:** a laid-up machine still takes zero loss.
- **Re-verified:** per-night cap `Math.min(8, ...)` at `src/farmbench/engine/machinery.ts:1537-1541` and decay
  `Math.max(0.1, 1/(1+exposureCount*0.25))` at `src/farmbench/engine/machinery-system.ts:2578-2582`
  (source-verified). Precision: each night's loss is bounded and decays, but the cumulative sum over many
  nights is not strictly bounded (it grows harmonically); what is truly absent is any escalation of
  breakdown probability from `coldExposureCount`, which no code reads.

## New findings (enhancement pass)

### NEW-01 [Medium] `coldStartRiskPct` is never cleared, so the status and alert can report 25% after winterising and in summer

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery-system.ts:500,517,523` (writes only when `coldRisk > 0`);
  `src/farmbench/tools/registry/machinery.ts:741-748` (read prefers the persisted value over recomputation);
  `src/farmbench/engine/observe-alerts.ts:1519-1526` (alert fires on the persisted value with no freezing or
  `winterDiesel` check).
- **Why:** once a freezing night stamps `coldStartRiskPct = 25`, no path removes it. `refuel` with winter
  grade sets `winterDiesel: true` but does not touch the field, and the wear pass only overwrites it when the
  new risk is greater than zero. `get_machinery_status` therefore keeps showing 25% and the observation keeps
  alerting "refuel with winter diesel" for an already-winterised machine, and the alert persists into summer
  (the persisted value is not season-gated). The real risk is 0 in both cases
  (`coldStartFailureRisk` returns 0 for winter diesel or non-freezing weather, `machinery.ts:1494-1500`).
- **Exact fix:** make the read paths derive the value from current state (`coldStartFailureRisk(winterDiesel,
  freezing)`) instead of trusting a persisted snapshot, or clear `coldStartRiskPct` in the `refuel` handler
  and on season exit, and gate the alert on `winterDiesel !== true && freezing`.
- **Positive regression:** refuel winter grade on a freezing day, then `get_machinery_status` reports 0% and
  the alert disappears; the same holds on a warm day after a cold night.
- **Negative regression:** a summer-diesel machine on a freezing night still reports 25% and still alerts.

### NEW-02 [Low] Status description says no-tank implements are exempt from cold soak, contradicting the exposure pass

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery.ts:637` (description), `:723-725`
  (`coldExposureApplicable`), `src/farmbench/engine/machinery-system.ts:2556-2560` (Night exposure pass).
- **Why:** the tool description says "implements without a tank are exempt from cold soak", but the exposure
  pass explicitly soaks any machine with `winterExposureEligible === true` even with no tank, and every
  purchased machine is stamped eligible (`registry/machinery.ts:1158`). The status field simultaneously
  reports `coldExposureApplicable: true` for those machines. An agent reading the description will under-
  prepare implements for freeze damage.
- **Exact fix:** correct the description to say implements without a tank take water-freeze cold soak but no
  fuel-start risk, or narrow `winterExposureEligible` to genuinely water-carrying equipment if that is the
  intent.
- **Positive regression:** a stored no-tank sprayer in freezing weather reports `coldExposureApplicable: true`
  and the description no longer claims exemption.
- **Negative regression:** a machine with no exposure eligibility still reports `false` and is skipped by the
  Night pass.

## Enhancement pass summary

| Finding | Disposition | Note |
|---|---|---|
| F1 | Corrected | High unchanged; "one phase" is exact only for `coldStartDriverCounterfactual`; the priced lens path runs 365 days. Pre-stamped arm difference remains. |
| F2 | Confirmed | `machinery-system.ts:378-386,441-448`. |
| F3 | Confirmed | `registry/machinery.ts:741-748`. |
| F4 | Confirmed | No warm-up handler anywhere in the tool surface. |
| F5 | Confirmed | `machine-capability.ts:266-284`; winter grade only written by `refuel`. |
| F6 | Confirmed | Constants live in `machinery.ts`; prompt fix is out of scope for this pass. |
| F7 | Confirmed | Cap + decay verified; cumulative sum is harmonic, not strictly bounded. |
| NEW-01 | New (Medium) | Stale `coldStartRiskPct` after winterising / out of season. |
| NEW-02 | New (Low) | Description contradicts cold-soak behaviour. |

Evidence classes: all material claims source-verified; runtime not re-probed (seed 42, current ruleset,
"standard diversified farm", 365 days).

Fix assessments: F1 valid in direction but needs improvement - the lens steps are static tool calls run once
before the day loop (`lifecycle-drivers.ts:1699-1721`), so a 1,460-step array is the wrong shape; add a
horizon-driven arm loop (or reuse the scripted farm-year runner) and keep only the initial condition in the
transform. F2 valid. F3 valid. F4 valid (the documentation half is outside this report's scope). F5 valid.
F6 valid but targets `prompts/`, which this pass must not edit. F7 valid as a product decision. NEW-01 valid.
NEW-02 valid.

Collisions: F1's transform change overlaps any other report that prices the `cold_start` lens; F2's
`probability` move is local to `createMachinerySystem` and does not touch the heat-dome constant collision
documented in the cross-report synthesis.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F1 | High | OPEN | `COLD_START_DRIVER_SPEC` still steps one `end_phase`, and the arm transform pre-stamps condition 95/35, `laidUp`/`winterDiesel` and `outOfService` (`runner/lifecycle-drivers-environmental.ts:1961-2014`); the priced lens runs 365 days (`:2013`), so the delta stays transform-dominated. No register fix. |
| F2 | Medium | OPEN | `coldRisk` is computed at `engine/machinery-system.ts:378-383` but `probability += coldRisk` sits inside `if (inRegime)` (`:441-448`); acquired machines are `winterExposureEligible: true` (`tools/registry/machinery.ts:1158`), so the no-tank branch is normal for implements. No register fix. |
| F3 | Medium | OPEN | `get_machinery_status` returns `coldStartRiskPct: null` whenever `fuelTankL === undefined` (`tools/registry/machinery.ts:741-748`) even though `coldExposureApplicable` is true via `winterExposureEligible` (`:723-725`). No register fix. |
| F4 | Medium | DEFERRED | No warm-up action exists (grep `warm_machine|warm_up|warmUp|preheat|block_heater` over `src/farmbench` is empty); prerequisite is a product decision plus a new tool entry in `tools/registry/machinery-logistics.ts` alongside `refuelToolEntry` (`:777`). |
| F5 | Medium | OPEN | `machineCapabilityVerdict` refuses on `winterDiesel !== true` regardless of tank presence (`engine/scheduler/machine-capability.ts:266-284`); `winterDiesel` is written only by `refuel` (`tools/registry/machinery-logistics.ts:942,971,1054`), which requires a tank. No register fix. |
| F6 | Low | DEFERRED | Both constants live in `engine/machinery.ts` (`COLD_WEAR_MULTIPLIER` `:195`, `COLD_START_UPSET_PCT` `:1505`; the report's `:181/:1491` are stale), not `machinery-system.ts`; prerequisite is an edit to `prompts/environmental-prompts/45-cold-start-machinery-farmer.md`, outside this pass. |
| F7 | Low | DUPLICATE | `prompt_results/agent-environmental-readiness-v2/equipment-winter-lay-up-farmer/findings-and-fixes.md#F5` - same 8-point cap (`machinery.ts:1553`) and `max(0.1, 1/(1+count*0.25))` decay (`machinery-system.ts:2578-2582`); `coldExposureCount` is read only for that decay, never for breakdown. |
| NEW-01 | Medium | OPEN | `coldStartRiskPct` is written only when `coldRisk > 0` (`machinery-system.ts:500,517,523`); `refuel` never clears it, status trusts the persisted value (`tools/registry/machinery.ts:744-748`) and the alert has no freezing/`winterDiesel` gate (`observe-alerts.ts:1519-1526`). No register fix. |
| NEW-02 | Low | OPEN | The `get_machinery_status` description says no-tank implements are exempt from cold soak (`tools/registry/machinery.ts:637`) while `coldExposureApplicable` (`:723-725`) and the Night pass (`machinery-system.ts:2556-2562`) soak any `winterExposureEligible` machine. No register fix. |
<!-- closure-pass:end -->
