# Findings and fixes — cold-start machinery farmer (re-run)

Severity order: Critical / High / Medium / Low. All findings re-verified this pass.

## F-01 — High — Profit lens is a 1-day machine-condition proxy, not a cold-start season

**Evidence (source-verified):** `machineLens` (`lifecycle-drivers-environmental.ts:457-471`) backs id `cold-start-machinery-farmer` (`:940-946`) with `SOUND`/`WORN` condition/resale patches. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`); `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `cold_start` driver comparing winter-diesel/laid-up vs summer-diesel/exposed machines on condition, downtime, repair cash and NAV.

## F-02 — Medium — Cited `COLD_START_UPSET_PCT` does not exist

**Evidence (source-verified):** no `COLD_START_UPSET_PCT` symbol exists anywhere in `src/`. The 0.25 magnitude is an inline literal in `machinery.ts#coldStartFailureRisk:1312` and duplicated in `#sprayerWaterFreezeRisk:1323` (whose comment at `:1319-1321` says it "shares the published 0.25 freezing risk band" — but no named constant is published). **Runtime-probed:** `(false,true)=0.25`, `(true,true)=0`.
**Fix:** export a named `COLD_START_UPSET_PCT` constant and use it in both helpers; update the prompt/doc citation.

## F-03 — Medium — Cold breakdown uplift excludes machines without a fuel tank

**Evidence (source-verified):** `machinery-system.ts:318-321` computes `coldRisk` only when `machine.fuelTankL !== undefined && machine.fuelTankL > 0`, then adds it at `:384` and rolls at `:385-392`. Non-fuel implements are covered only by `applyMachineColdExposure` (`:1693-1746`).
**Fix:** extend cold-risk eligibility to `winterExposureEligible` machines with a distinct sprayer-water risk source.

## F-04 — Medium — "Doubled wear" is actually a 4× switch in the live system

**Evidence (source-verified):** `COLD_WEAR_MULTIPLIER = 2` (`machinery.ts:140`) but `createMachinerySystem` sets `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5` (`machinery-system.ts:387`), i.e. 4× the mild-day wear. **Runtime-probed:** `weatherWearMultiplier` frozen 1.6, muddy 2.5 (separate soil/weather multipliers).
**Fix:** publish `appliedWearMultiplier` per machine and move the cold decision into `applyMachineWear` for a single authority.

## F-05 — Low — Capability gate ignores undefined winter-diesel grade

**Evidence (source-verified):** `scheduler/machine-capability.ts:233-239` checks `winterDiesel === false`; a legacy machine with the field absent passes the gate but still rolls a 0.25 cold-start risk in `machinery-system.ts:317-320`.
**Fix:** gate on `winterDiesel !== true` and expose `daysUntilFreezingSeason` to the agent.

## Confirmed working (not findings)

- Temperature-driven `isFreezingSeason` with calendar fallback (source-verified).
- Real breakdowns with downtime/parts and repair; `COLD_START_REFUSED` registered (source-verified).
- Nightly cold exposure reduces condition/resale with lay-up protection and six-loss cap (`:1693-1746`) (source-verified).
- Observation publishes `coldStartRiskPct`, `laidUp`, `freezing`, `condition` with enabling tools (source-verified).

## Previously-reported items that no longer reproduce

None; all five prior findings still reproduce. Note: the 0.25 band is now *documented* in a comment (`:1319-1321`) but still lacks the named constant the prompt cites, so F-02 stands.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
