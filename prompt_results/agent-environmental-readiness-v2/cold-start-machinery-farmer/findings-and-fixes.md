# Findings and fixes — cold-start machinery farmer (re-run)

Severity order High → Medium → Low. All findings re-verified this pass. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## F-01 — High — Profit lens is a 1-day machine-condition proxy, not a cold-start season

**[S]** `runner/lifecycle-drivers-environmental.ts#machineLens:460-471` backs id `cold-start-machinery-farmer` at `:943-949` with `SOUND`/`WORN` condition/resale patches and arms `['warmed','cold-start']`; no freezing day, breakdown or lay-up step is present. **[S]** `scenario-library.ts:795` defaults to `spec.horizonDays ?? 1` and this spec has none. **[C]** committed lens row (seed 3, `deltaCents: 349952`) in `docs/reference/scripted-year-baseline.json`.

**Fix:** add a 365-day `cold_start` driver comparing winter-diesel/laid-up versus summer-diesel/exposed fleets on condition, downtime, repair cash and NAV across seeds 1/2/3.

## F-02 — Medium — Cited `COLD_START_UPSET_PCT` does not exist

**[S]** No `COLD_START_UPSET_PCT` symbol exists anywhere in `src/` (repo-wide grep this pass). The 0.25 magnitude is an inline literal in `machinery.ts#coldStartFailureRisk:1307-1313` (`:1312`) and duplicated in `#sprayerWaterFreezeRisk:1322-1323`; the comment at `:1319-1320` says the latter "shares the published 0.25 freezing risk band" but no named constant is exported. **[R]** `coldStartFailureRisk(false, true) === 0.25`, `coldStartFailureRisk(true, true) === 0`.

**Fix:** export `COLD_START_UPSET_PCT = 0.25` from `machinery.ts` (or `machinery-system.ts` as the prompt cites) and use it in both helpers; update the doc/prompt citation.

## F-03 — Medium — Cold-start breakdown uplift excludes machines without a fuel tank

**[S]** `machinery-system.ts:318-321` computes `coldRisk` only when `machine.fuelTankL !== undefined && machine.fuelTankL > 0`, then adds it to the roll probability at `:384`. Implements without a tank are covered only by `applyMachineColdExposure:1688-1746`, gated on `winterExposureEligible` (`:1712-1713`), so a sprayer with residual water but no onboard diesel never rolls a cold-start failure.

**Fix:** extend cold-risk eligibility to `winterExposureEligible` machines with a distinct `sprayerWaterFreezeRisk` source, and stop double-counting when both sources apply.

## F-04 — Medium — "Doubled wear" is a 4× switch in the live system

**[S]** `machinery.ts#COLD_WEAR_MULTIPLIER = 2` (`:140`), but `machinery-system.ts#createMachinerySystem:387` sets `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5`, i.e. 4× the mild-day wear factor. **[R]** `weatherWearMultiplier` gives muddy 2.5, frozen 1.6 and forced-muddy 3.75 — separate soil/weather multipliers layered on top of the 4× switch.

**Fix:** publish `appliedWearMultiplier` per machine and route the freezing decision through a single authority (`applyMachineWear`) so "doubled" has one meaning.

## F-05 — Low — Capability gate ignores an undefined winter-diesel grade

**[S]** `scheduler/machine-capability.ts:233-239` checks `machine.winterDiesel === false`; a legacy machine with the field absent passes the gate yet still rolls a 0.25 cold-start risk in `machinery-system.ts:317-320`. No `daysUntilFreezingSeason` value is exposed to the agent.

**Fix:** gate on `winterDiesel !== true` and publish `daysUntilFreezingSeason` in `get_machinery_status`.

## Confirmed working (not findings)

- Temperature-driven `isFreezingSeason` with calendar fallback — **[S]** `machinery.ts:1248`.
- Real breakdowns with downtime/parts/repair and a registered `COLD_START_REFUSED` — **[S]** `machinery-system.ts`, `scheduler/machine-capability.ts:240-243`.
- Nightly cold exposure reduces condition/resale with lay-up protection and a six-loss cap — **[S]** `machinery-system.ts:1688-1746`.
- Observation publishes `coldStartRiskPct`, `laidUp`, `freezing`, `condition` with enabling tools — **[S]** observation/machinery views.

## Previously-reported items that no longer reproduce

None; all five prior findings still reproduce. The 0.25 band is now documented in a comment but still lacks the named constant (F-02).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
