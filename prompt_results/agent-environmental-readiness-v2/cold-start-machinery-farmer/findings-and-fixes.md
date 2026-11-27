# Findings and fixes — cold-start machinery farmer

Severity order: Critical / High / Medium / Low. Probe labels used only where a probe was run.

## F-01 — High — Profit lens is a 1-day machine-condition proxy, not a cold-start season

**Evidence:** `lifecycle-drivers-environmental.ts#machineLens` (`:457-471`) backs id `cold-start-machinery-farmer` (`:940-946`) with `SOUND`/`WORN` condition/resale patches (`:674-685`). `scenario-library.ts#runLensCounterfactual` (`:788`) defaults `days = 1`; `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `cold_start` driver comparing winter-diesel/laid-up vs summer-diesel/exposed machines on condition, downtime, repair cash and NAV.

## F-02 — Medium — Cited `COLD_START_UPSET_PCT` does not exist

**Evidence:** full `src/` grep finds no `COLD_START_UPSET_PCT`. The 0.25 magnitude is an inline literal in `machinery.ts#coldStartFailureRisk:1312` and duplicated in `sprayerWaterFreezeRisk:1323`. Runtime-probed: `(false,true)=0.25`, `(true,true)=0`.
**Fix:** export a named constant from `machinery-system.ts` (or `machinery.ts`) and use it in both helpers; update the prompt/doc citation.

## F-03 — Medium — Cold breakdown uplift excludes machines without a fuel tank

**Evidence:** `machinery-system.ts:317-320` computes `coldRisk` only when `machine.fuelTankL > 0`; `probability += coldRisk` at `:379` and roll at `:383-392`. Non-fuel implements are covered only by `applyMachineColdExposure` (`:1647-1719`).
**Fix:** extend the cold-risk eligibility to `winterExposureEligible` machines, with a distinct sprayer-water risk source.

## F-04 — Medium — "Doubled wear" is actually a 4× switch in the live system

**Evidence:** `COLD_WEAR_MULTIPLIER = 2` (`machinery.ts:140`) but `createMachinerySystem` sets `wearFactor = freezing ? 2 : 0.5` (`machinery-system.ts:382`), i.e. 4× the mild-day wear. Runtime-probed: frozen `weatherWearMultiplier = 1.6`, muddy `= 2.5`.
**Fix:** publish `appliedWearMultiplier` per machine and move the cold decision into `applyMachineWear` for a single authority.

## F-05 — Low — Capability gate ignores undefined winter-diesel grade

**Evidence:** `scheduler/machine-capability.ts:233-239` checks `winterDiesel === false`; a legacy machine with the field absent passes the gate but still rolls a 0.25 cold-start risk in `machinery-system.ts:317-320`.
**Fix:** gate on `winterDiesel !== true` and expose `daysUntilFreezingSeason` to the agent.

## Confirmed working (not findings)

- Temperature-driven `isFreezingSeason` with calendar fallback (`machinery.ts:1248-1253`); runtime-probed warm-December and cold-October cases.
- Real breakdowns with downtime/parts and repair (`machinery-system.ts:383-407`; `machinery.ts:360-369`), `COLD_START_REFUSED` code registered (`tool-codes.ts:190,683`).
- Nightly cold exposure reduces condition and resale, with lay-up protection and a six-loss cap (`machinery-system.ts:1487-1518,1647-1719`).
- Observation publishes `coldStartRiskPct`, `laidUp`, `freezing`, `condition` and alerts with enabling tools (`observe.ts:1942-1954`; `observe-alerts.ts:1102-1108`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
