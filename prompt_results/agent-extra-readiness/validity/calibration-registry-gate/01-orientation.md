# Stage 1 — Orientation

Does the agent see both release paths and their inputs?

## What the design docs promise

`lat.md/engine-support.md#Rules and calibration` says:

> `CalibrationBand` registers calibration claims so a published band can be checked
> against a measurement rather than trusted as prose.

That sentence promises a bridge: a **claim** carries a **band**, and the band is
checked against a **measurement**. `lat.md/validity.md#Calibration and performance`
describes the other end of the bridge: per-domain bands compared with modeled values,
and `calibrationAcceptanceGate` turning band dispositions into a publish decision.
`lat.md/validity.md` (Publication gates) adds that V8 requires exactly one metric per
band id and that a band held open by `CALIBRATION_ACCEPTANCE_BLOCKERS` fails even when
its metric claims a pass.

So the documented contract is: two ledgers (claim registry, band acceptance) that can
be reconciled, with V8 as the publication consumer.

## What actually exists

There are **two unrelated `CalibrationBand` types** with the same name:

| Module | Type | Fields |
| --- | --- | --- |
| `src/farmbench/engine/calibration-registry.ts` | `CalibrationBand` (line 7) | `min`, `max`, optional `unit`, `basis`, `tolerancePct` — no id |
| `src/farmbench/validity/calibration.ts` | `CalibrationBand` (line 244) | required `id`, `sourceId`, `domain`, `unit`, `min`, `max`, `tolerancePct`, `testId`, `confidence`, `basis` |

`CalibrationClaim` (`engine/calibration-registry.ts:16`) embeds the **engine** type;
`CALIBRATION_BANDS` (`validity/calibration.ts:396`) is an array of the **validity**
type. Nothing converts one into the other and no module imports both.

An agent playing a season sees none of this. The public tool surface exposes
*equipment maintenance* calibration only:

- `calibrate_equipment` (`tools/registry/machinery-logistics.ts#calibrateToolEntry`),
  registered through `tools/registry/machinery.ts#machineryToolEntries` → `tools/registry.ts#TOOL_REGISTRY`,
  reached by `runner/dispatcher.ts#invokeTool` → `#invokeToolCore` → `findTool`.
- `get_machinery_status` (`tools/registry/machinery.ts:638`), whose machine rows carry
  `calibrationDays` (line 781).
- `recalibrate_sensor` (`tools/registry/machinery-repair.ts:652`) and
  `get_forecast_calibration` (`tools/registry/info-economy.ts:1364`) for sensors and
  weather forecasts.

`engine/observe.ts#buildObservation` exposes no machinery calibration view at all
(the only machinery-related projection is the fuel reserve map at line 266), and
`get_observation` (`tools/registry/observe.ts:316`) exposes provenance status
(`evidenceStatusSummary`, optional `provenanceGapReport`) but no calibration band or
registry status. There is no tool that reads either release path.

## Findings

- **L-7 (Low) Two different "calibrations" share one name.** Equipment calibration
  (`engine/calibration.ts`, `calibrate_equipment`), claim/band calibration
  (`engine/calibration-registry.ts`, `validity/calibration.ts`) and forecast
  calibration (`get_forecast_calibration`) are unrelated concepts. Tool descriptions
  and the docs never disambiguate them, so an agent can reasonably call
  `calibrate_equipment` expecting to affect the release calibration, or ignore it
  because it thinks "calibration" is a release-side concern.
- **H-2 (High) The documented claim↔band bridge does not exist.** See
  [02-claim-inventory.md](02-claim-inventory.md) and
  [findings-and-fixes.md](findings-and-fixes.md#h-2-registry-claims-are-never-validated-against-the-band-verdict).
- **L-10 (Low) The calibration state an agent can act on is exposed raw and
  undocumented.** `get_machinery_status` returns `calibrationDays` but its description
  (line 648-654) never mentions calibration, and no readout computes due/overdue from
  `CALIBRATION_INTERVAL_DAYS` even though that constant is in the public engine facet
  (`public/engine-core.ts`). The agent must already know the intervals to act before a
  penalty.

## What works

- The validity docs accurately describe V8's coverage requirement and the blocker
  registry behaviour (`lat.md/validity.md`, Publication gates and Machine-readable
  acceptance blockers).
- The equipment-calibration tool is registered, reachable through the dispatcher, and
  its provider schema can express `kind`, `machineId` and `workerId`
  (`tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, per-tool table for
  `calibrate_equipment`).
- `get_machinery_status` does expose the persisted stamps, so the information is not
  hidden, only uninterpreted.

## Probe substitute (live-caller chain)

```
runner/dispatcher.ts#invokeTool
  → runner/dispatcher.ts#invokeToolCore
  → tools/registry.ts#findTool (TOOL_REGISTRY)
  → tools/registry/machinery.ts#machineryToolEntries
  → tools/registry/machinery-logistics.ts#calibrateToolEntry   // stamps calibrationDays
  → engine/machinery-system.ts#createMachinerySystem            // reads calibrationOverdue
```

```
season/cli.ts#runSeasonEvidenceCli
  → season/reports.ts#collectSeasonEvidence
  // archives + exploits + dominance only; no calibration section
```

The release-calibration registry and band paths have no season or tool entry point.
