# Stage 4 - Flood incident playbook response

## What works (source-verified)

- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.flood`
  publishes three actions - `move_machinery` (3,500c), `sandbag` (2,500c),
  `pump` (3,000c) - with `lossPerDayCents: 22_000` and a 2-day deadline.
- `openIncident`/`respondToIncident` are registered tools
  (`src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`)
  in the operations domain; actions are charged to `repairs`, once-keyed by
  `incidentResponseOnceKey`, and containment is all-or-nothing over the action
  list (`lat.md/runner-scripts.md#Emergency response playbooks`).
- `advanceIncidentsNight` posts a bounded `losses` charge per missed deadline
  under `incidentLossOnceKey`, so ignoring a flood costs more than responding.
- `EVENT_MAGNITUDES.flood` is `{low: 0.65, high: 1.25}`
  (`src/farmbench/engine/events-breadth.ts`), and a flood event cuts grid power
  and opens a real incident (`power_outage` path).

## Gaps for an agent

- **Protection bypasses the bounded authority.**
  `#applyPlaybookAssetEffect` sets `floodSafe: true` on *every* machine and
  `floodProtected: true` on *every* structure, without the
  `floodProtectedThroughDay`/`floodProtectedYearIndex` horizon stamps that
  `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` (exposed
  at `infrastructure.ts` line 938 with validated asset ids) writes. Two writers,
  one unbounded, for the same flags (Medium).
- The `power_outage` playbook's `check_cold_chain` sets `coldStore: true` on
  every structure - a caller-attested capability flag rather than a check of
  actual cooling equipment (Medium; also matters for milk cold-chain prompts).
- **Calibrated flood duration is not used by the natural hazard.**
  `src/farmbench/engine/calibrated-weather.ts#majorFloodDurationTicks` /
  `#majorFloodTrafficabilityDays` are consumed only by
  `src/farmbench/engine/events.ts#armCatalogEvent` (line 369) for *armed*
  campaigns; the rolled natural flood uses the catalog `duration_ticks: 12`
  (`src/farmbench/catalog/data/events/events.json`). The calibrated band
  therefore does not shape ordinary flood settlement (High).

## Verdict

**Exposed and effective**: responding changes state and costs less than
ignoring. The protection writes and the calibrated duration are the weak seams.
