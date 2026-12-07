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

## F6 — [Low] Stale symbol-location references in the prompt/notes

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery.ts:181,1491`.
- **Why:** the prompt attributes `COLD_START_UPSET_PCT` and `COLD_WEAR_MULTIPLIER` to
  `machinery-system.ts`; both live in `machinery.ts`.
- **Exact fix:** update the prompt/reference to `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and
  `#COLD_WEAR_MULTIPLIER`.
- **Positive regression:** `lat`/symbol lookup resolves both names.
- **Negative regression:** none.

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
