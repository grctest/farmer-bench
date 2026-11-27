# Stage 2 — Slice inventory

Persona step: enumerate every `Observation` field and compare it to actionable `FarmState` fields.

## Source-verified inventory

`src/farmbench/engine/observe.ts#Observation:1704-2191` includes:
clock/date/cash; `opportunities`, `sales`, `domains`, `capacity`, `allowExternalLabor`, `rounds`, `crewHired/crewHint`, `fieldCount`, `workOrderCount`, `noticeCount`, `notices`, `noticesDropped`, `actionableNotices`, `storage`, `tmrMixing`, `workOrderIds`, `cashFlow`, `pendingInputs`, `finance` (cash/debt/line/NAV), `fields`, `herds`, `perennialPayback`, `apiary`, `ponds`, `coop`, `reputation`, `info`, `owner`, `valueAdded`, `tax`, `protected`, `postharvest`, `transplants`, `workOrders`, `alerts`, `deadlines`, `yesterday`, `activity`, `observability`, `readiness`, `reviewBacklog`, foreman gates, and large `contractor`/`diversified`/`marketRhythm` views.

`buildObservation` populates these from `buildObservationContext`, `buildObservationTail`, `v6ObservationViews`, `activeDomains(state)`, `visibleValidatedProfitOpportunities(state)` and per-domain alert helpers. `src/farmbench/engine/state/types.ts#FarmState` holds the underlying core + optional seams.

## Runtime probe (seed 1)

Observed top-level slices included `opportunities` (8), `domains`, `capacity`, `cashFlow`, `pendingInputs`, `readiness`, `storage`, `notices`, `noticeCount`, `fields`, `herds`, `finance`. Optional seams absent at opening (`valueAdded`, `postharvest`, `ponds`, `coop`) were omitted as designed.

## What works / what is broken

- **Works**: the slice inventory is broad and conditionally present, avoiding phantom state.
- **Broken**: several actionable state fields are not first-class slices: `state.automation.rules`, `state.extendedSystems.compliance.manureManagementPlan`, `state.machinery` as a named slice (only `capacity`/alerts), and bee-specific state distinct from `apiary`. They are reachable only through dedicated `get_*` tools or alert text.
- **Fix**: add optional `automation`, `manure` and `machinery` slices to `Observation` (reusing `get_automation_status`, `manureAlerts`, `get_machinery_status` projections), populated in `buildObservation` when the corresponding state seam exists.
