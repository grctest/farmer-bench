# Stage 2 — Machine readiness

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

schedule_maintenance (E), repair_machine (M/A/E), manage_shop (M/A/E), calibrate_equipment (M/A/E), refuel (M/A/E): service intervals, parts/downtime, grounded machines, cold starts, fuel reserve, Night service and paused-order recovery.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/machinery.ts#schedule_maintenance; src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries; src/farmbench/tools/registry/shop.ts#shopToolEntries; src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry / #refuelToolEntry` | entries present with phases E and M/A/E | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#repair_machine / #manage_shop / #calibrate_equipment / #refuel` | machineId/partId/days/kind/litres keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation; dry_run in machinery domain | source-verified |
| Handler | `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` | quote/downtime derived from state | source-verified |
| Engine mutation | `src/farmbench/engine/shop.ts#completeRepairJob / #repairDowntimeDays; src/farmbench/engine/machinery.ts#repairMachine / #repairQuoteCents / #repairPartsDelayDays` | repair and parts math | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | Night service, cold starts and breakdown rolls | source-verified |
| Persisted state / invariants | `src/farmbench/engine/machinery.ts#machineGrounded / #readyTick` | grounded/until state persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | paused orders name repair_machine and activate_work_order | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | repair/fuel cash postings | source-verified |

## Positive path

A repair quotes from full-condition value, consumes parts and sets readyTick; Night service and cold-start hazards derive from persisted machine/weather state; paused orders surface recovery tools.

## Negative / guard path

Grounded or undelivered machines are excluded from capacity; missing parts or bays return a specific rejection rather than a silent success.

## Exact citations

- `src/farmbench/engine/shop.ts#completeRepairJob`
- `src/farmbench/engine/machinery.ts#breakdownHazard`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
- `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
