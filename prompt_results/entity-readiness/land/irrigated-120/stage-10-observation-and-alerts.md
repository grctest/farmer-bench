# Stage 10 — Observation and alerts

## Scope

Verify `get_field_status`, `get_land_auctions`, `buildObservation`, `MAX_OBSERVED_NOTICES`,
`NEAR_TERM_DEADLINE_DAYS`, lease-notice alerts and `zoneBriefingAlerts` disclose the A+ class and
`irrigation_pivot` feature, the next enabling tool and the deadline; a hidden notice or unseen
deadline is a finding.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Field status read | pass | `observability.ts#getFieldStatus` (order 1.5, phase `*`): `soilClass`, `parcelFeatures` (`catalogParcel?.features ?? field.parcelFeatures`), `trafficable`, `drainage`, `fieldWaterBudget`, `waterService` (with `nextRejectionCode`, `nextRejectionReason`, `enablingTool`), `fieldHistory`, optional `zones` | source-verified |
| Land auction read | pass | `land-auctions.ts#get_land_auctions`: `soilClass`, `parcelFeatures`, `reservePriceCents`, `reserveCentsPerAcre`, `engineReserveCentsPerAcre`, `topNeighbourBidCentsPerAcre`, `windowStatus`, `daysUntilClose`, `isOpen` | source-verified |
| Observation catalogues | pass | `observe.ts#buildObservation` publishes `catalogues.parcels` with `soilClass`, `features`, `startingLease`, `annualRentCentsPerAcre`, `purchasePriceCentsPerAcre` (6419–6435) | source-verified |
| Lease deadlines visible | pass | `observe-alerts.ts` pushes `lease_notice` (enabling `give_lease_notice`) and `lease_renewal` (enabling `get_lease_status`) at lines 988–1001 | source-verified |
| Notice/deadline caps | pass | `observe-views.ts#MAX_OBSERVED_NOTICES = 100` (138); `#NEAR_TERM_DEADLINE_DAYS = 3` (141); actionable notices are kept ahead of passive ones (7790–7792) | source-verified |
| Zone alerts | pass | `zoneBriefingAlerts` called in `observe-views.ts` (7597) and flattened with cause chains; empty when no zones | source-verified |
| Water rejection sentences | pass | `observe-alerts.ts#WATER_REJECTION_SENTENCES` maps engine codes, `waterRejectionEnablingTool` names `buy_water_right`; a 1 mm probe of `checkIrrigationFeasibility` sets `nextRejectionCode` | source-verified |
| Lease notice alert payload | pass | `observe-alerts.ts` (993): due day = `lease.noticeDay`, `enablingTool: give_lease_notice`; `get_lease_status` also returns `noticeFiledDay`, notice status and upcoming installments | source-verified |
| Budget deadline visibility | pass | `get_upcoming_obligations` exposes the payable wall; `buildObservation` dedupe/caps notices via `uniqueNoticeId` and `MAX_OBSERVED_NOTICES` | source-verified |
| Field status water probe agrees with order gate | **defect** | `fieldDecisionProjection` passes only `field.parcelFeatures` to `ensureFieldWater`/`checkIrrigationFeasibility` (`observe-alerts.ts` 4220–4232), while `assertIrrigationOrderGates` resolves features from the catalog. On an acquired `irrigated_120` field (no `parcelFeatures`) the readout reports `NO_WATER_RIGHT` even though an irrigation order is accepted; once a right exists the readout agrees — **IR-01** | source-verified |

## Trace

- **Public tools**: `get_field_status`, `get_land_auctions`, `get_observation`, `get_lease_status`,
  `get_winterisation_status`, `get_drainage_status`, `get_water_status`, `get_zone_alerts`,
  `get_notices` (paged).
- **Handler → projection**: `get_field_status` → `fieldDecisionProjection` / `fieldWaterBudgetView`;
  `get_land_auctions` merges catalog auction definitions with `state.landAuctions.lots`.
- **Engine mutation**: none (read-only).
- **Scheduler / Night**: no observation writer; alerts derive from persisted state each tick.
- **Persisted state**: `notices`, `programsState.applications` (lease notices), `landAuctions.lots`,
  `water.rights/wells`, `field.parcelFeatures`, `field.drainage`.
- **API surface**: `availableToolsForState` includes all of these at their declared phases
  (`get_field_status` `*`; `get_land_auctions` `*`; `get_lease_status` `*`).
- **Exact symbols**: `tools/registry/observability.ts#getFieldStatus` (501);
  `tools/registry/land-auctions.ts#get_land_auctions` (148);
  `engine/observe-views.ts#MAX_OBSERVED_NOTICES` (138), `#NEAR_TERM_DEADLINE_DAYS` (141), zone call
  (7597); `engine/observe-alerts.ts#fieldDecisionProjection`, lease deadlines (988–1001);
  `engine/realism/zone-observation.ts#zoneBriefingAlerts` (53).

## Status

**Functional in source with one visibility mismatch.** The A+ class, pivot feature, water budget,
lease notice/renewal deadlines and next enabling tools are all disclosed, and the deadline and
notice caps are bounded. Because the vocabulary falls back to the catalog for `parcelFeatures` but
the water service probe does not, state-level status can report `NO_WATER_RIGHT` for a parcel that
the order gate would actually accept (IR-01). Runtime not re-probed.
