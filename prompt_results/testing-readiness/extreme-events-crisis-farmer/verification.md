# Verification - extreme-events / compound-disaster crisis farmer

## Method

- Read `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/runner-scripts.md`,
  `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/crops.md` (plus the rest of
  the non-test graph) and root `README.md`.
- Read the listed source modules in `src/farmbench/engine/` and the event, emergency and
  disaster-aid tool registries.
- Targeted runtime probe (no test suite, benchmark or provider):
  `bun /tmp/opencode/probe-events.ts` from `/workspace/farmer-bench` with Bun 1.4.5.

## Command

```sh
cd /workspace/farmer-bench
bun /tmp/opencode/probe-events.ts
```

## Observed

- 56 probe assertions passed; 1 assertion failed and is the confirmed E-2 defect
  (`eventLossCents` 200,000 > quoted exposure 100,000).
- One line recorded the confirmed E-1 defect:
  `createRun disasterCampaign option -> cannot arm disaster campaign: CAMPAIGN_ALREADY_ARMED`.
- Campaign over real ticks: 8 `endPhase` calls on seed 1 (armed through
  `armDisasterCampaign`), night 1 produced the derecho + power_outage steps, night 2 added
  exactly one flood step.
- Incident probe: contained incident not charged; partially contained incident charged once,
  below the full daily loss; repeat call did not double-charge.
- Disaster aid: OK at 20 acres x 12,000 cents, due day 46; LATE_NOTICE, MISSING_DOCUMENT
  and INVALID_LOSS paths returned their codes.

## Not probed

- No `bun test`, coverage, golden or benchmark run (forbidden by the brief).
- No live model provider.
- No full 365-day scored season: the "still solvent with appropriate mitigation" question is
  **runtime not re-probed**. The mitigation economics were probed at the settlement-function
  level only.
- Crop-loss insurance 72-hour workflow was source-verified, not runtime-probed.
