# Cold-start machinery farmer — agentic readiness audit (v2, re-run)

## Verdict

**Cold-start failure and doubled cold-season wear are live and consequential; three calibration/wiring gaps remain, and the profit lens is still a 1-day proxy.** Freezing is temperature-driven with a calendar fallback, summer diesel in freezing weather produces a real 0.25 breakdown uplift, and nightly cold exposure reduces condition/resale with lay-up protection. Still broken: the cited `COLD_START_UPSET_PCT` constant does not exist (inline literals instead); the cold breakdown uplift excludes machines without a fuel tank; the "doubled wear" is actually a 4× switch; the capability gate ignores an undefined winter-diesel grade.

Evidence labels: **source-verified**, **runtime-probed** (read-only Node TS-strip calls), **committed-artifact** (committed config values). No live provider; nothing outside this folder modified.

## Lens

Cold-weather machinery failure only: does freezing weather truly disable equipment or is it a notice? Out of scope: crop marketing, livestock, energy except where a cold-start decision changes them.

## Key design docs (read first)

`lat.md/machinery-labor.md`, `lat.md/season-workflows.md`, `lat.md/cli-and-operations.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `machinery.ts#COLD_WEAR_MULTIPLIER = 2` (`:140`), `#applyMachineWear` (`:232`), `#breakdownHazard` (`:266`), `#isFreezingSeason` (`:1248`), `#coldStartFailureRisk` (`:1307`, returns 0.25 at `:1312`), `#sprayerWaterFreezeRisk` (`:1322`, 0.25 at `:1323`), `weatherWearMultiplier` (`:152`), `terrainFuelUplift` (`:178`).
- `machinery-system.ts#createMachinerySystem` (`:218`), cold-risk gate (`:318-321`, gated on `fuelTankL > 0`), `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5` (`:387`), `#applyMachineColdExposure` (`:1693-1746`), loss cap at `:1733`.
- `scheduler/machine-capability.ts:233-239` checks `winterDiesel === false`.
- `observe.ts#buildObservation` cold-risk view (`:1942-1954`), `observe-alerts.ts:1102-1108`.
- `runner/lifecycle-drivers-environmental.ts#machineLens` (`:457-471`), id (`:940-946`); `scenario-library.ts:791` (`days = 1`).

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Freezing detection](stage-2-freezing-detection.md) · 3. [Cold-start risk](stage-3-cold-start-risk.md) · 4. [Breakdown hazard](stage-4-breakdown-hazard.md) · 5. [Wear](stage-5-wear.md) · 6. [Mitigation](stage-6-mitigation.md) · 7. [Profit](stage-7-profit.md)

## What works (source-verified unless labelled)

- `isFreezingSeason` is temperature-driven with calendar fallback (`:1248-1253`).
- **Runtime-probed:** `coldStartFailureRisk(false,true)=0.25`, `(true,true)=0`; `weatherWearMultiplier` muddy 2.5 / frozen 1.6; `terrainFuelUplift` muddy 0.15 / frozen 0.05.
- Real breakdowns with downtime/parts and repair; `COLD_START_REFUSED` code registered.
- Nightly cold exposure reduces condition and resale, with lay-up protection and a six-loss cap.
- Observation publishes `coldStartRiskPct`, `laidUp`, `freezing`, `condition` with enabling tools.

## What is broken / missing for an AI agent

1. **High** — profit lens is a 1-day machine-condition proxy (`lifecycle-drivers-environmental.ts:940-946`; `scenario-library.ts:791`).
2. **Medium** — cited `COLD_START_UPSET_PCT` does not exist; 0.25 is an inline literal duplicated in two helpers.
3. **Medium** — cold breakdown uplift excludes machines without a fuel tank (`machinery-system.ts:318-321`).
4. **Medium** — "doubled wear" is a 4× switch (`wearFactor = freezing ? 2 : 0.5`, `:387`).
5. **Low** — capability gate ignores undefined winter-diesel grade (`machine-capability.ts:234`).

## Previously-reported items that no longer reproduce

None: all five prior findings still reproduce against current source.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
