# Profit

## Scope

Does a fixed-seed 365-day year reward continuity and punish unhandled outages, or are storms cosmetic?

## What works

- Outages are not purely cosmetic: they stop standing automation (`04-automation-skip.md`), cost
  generator fuel through the real ledger (`utilities`/`cash`, 135c/L at 1 L/night for a 20 kW unit),
  gate livestock milking/cold-chain (`livestock.ts` cooler failure on `!powerAvailable`, vaccine
  fridge warm-up in `herd-work.ts`), disable power-required security controls, and surface alerts.
  (`source-verified` + `runtime-probed`)
- `derivePowerAvailabilityFactor` (opt-in via `powerAvailabilityBucketEnabled`) feeds
  `environmentalQualityBreakdown(...).powerContinuityCents`
  (`-automationCapitalCents * (1 - availabilityFactor)`) and the
  `uptimeConditionAdjustment` stewardship signal. (`source-verified`)

## What is broken or missing for an AI agent

- **The continuity profit bucket is unreachable from `createRun` options (High F-01).**
  `CreateRunOptions` extends `RunConfigSelection` (so `enablePowerAvailabilityBucket` type-checks),
  but `facade.ts#createRun` does not forward it into `resolveRunConfig`. Runtime probe:
  `createRun({seed: '1', enablePowerAvailabilityBucket: true})` left
  `extendedSystems.power.availabilityFactor` undefined through a full outage. Only an explicit
  `runConfig: { enablePowerAvailabilityBucket: true }` turns it on. (`runtime-probed` +
  `source-verified`)
- **The bucket is a terminal-state proxy, not a season measure (High F-01).** Even when forced on,
  `derivePowerAvailabilityFactor` returns 1 whenever `gridUp` is true and 1 for a backed outage
  (coverage × endurance = 1 with 200 L reserve and 3 nights needed). So a storm outage in June has
  no effect on December NAV once the grid is back. Probe returned factor 1 both during a backed
  outage and after recovery. (`runtime-probed`)
- **`report_grid_outage extend` can manufacture unlimited outage (High F-02)**, and there is no
  counterfactual score that penalizes an unhandled outage more than the skipped automation. The
  default run's storm-continuity profit signal is therefore mostly "did fuel get burned and did an
  autonomous order fail to be proposed", which is thin and agent-controlled.

## Fix

- Forward `enablePowerAvailabilityBucket` in `facade.ts#createRun` (mirroring the existing
  `variableRegimeEnabled` forwarding):
  `...(options.enablePowerAvailabilityBucket === true ? { enablePowerAvailabilityBucket: true } : {})`.
- Replace the snapshot with yearly cumulative counters (`outageDaysUnserved`,
  `outageDaysTotal`, reset at year rollover) and price `powerContinuityCents` from the yearly ratio
  so an earlier outage still leaves a terminal mark.
- Bound yearly outage reporting (F-02) so the profit signal cannot be manufactured.
- A full fixed-seed 365-day NAV counterfactual (handled vs unhandled) remains to be measured; short
  3-night probes confirm the cost channels exist, not their annualized magnitude.
