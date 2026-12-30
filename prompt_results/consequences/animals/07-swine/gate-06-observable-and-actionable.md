# Gate 6 — Observable and actionable

**Verdict: Partially functional (source-verified).** `get_herd_status`, `careStatus`,
`herdRationStatus`, disease and sale-gate codes disclose cause, severity, ids, deadline and an
enabling tool in time; one readout seam (bunk default, F-02) and the alias schema seam (F-03)
remain.

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | `get_herd_status` (read-only), `manage_livestock action:inspect/standstill_status/processor_queue`, `get_cull_quote`, `get_livestock_guide` |
| Handler | `foundation.ts#get_herd_status`, `registry-livestock.ts#inspect` |
| Engine mutation | none (pure observations), with `cachedObservation` by state identity |
| Scheduler / Night caller | observations read `state` after tick |
| Persisted state | none |
| Observation / alert | `careStatus` (`neglected`, `healthPenaltyPerDay`, `reasons`), `herdRationStatus` (completeness, feed/water days), `bunk` (`assessBunkSpace`), `newborn.coldWetRisk` (`assessColdWetNewborn`), `withdrawal`, `standstill`, `processorPickupRisk`, notices (`HERD_INFECTION`, `DISEASE_OUTBREAK`, `WATER_AVAILABILITY_LOW`, `FEED_HAZARD_LOT`, `HUSBANDRY_DISCIPLINE`, `MMP_ANNUAL_UPDATE_LATE`, `HERD_SPILL_INCIDENT`) |
| Recovery action (named) | `enablingTool` on gate refusals; `careStatus.reasons` names `feed`, `water`, `bedding`, `pen_cleaning_due`, `vet`, `feed_reserve_empty`, `water_reserve_empty` |
| Buyer / disposal | `livestockSaleGate` codes (`LIVESTOCK_SALE_GATE_CODES`) + `livestockSaleEnablingTool` |
| Ledger / NAV | none |
| Source symbol & evidence | `foundation.ts` (`care`, `herdRationStatus`, `bunk`, `withdrawal`, `standstill`, `newborn`), `care.ts#careStatus`, `livestock-sale-gate.ts#livestockSaleEnablingTool`; **source-verified** |

## Earliest actionable observations (verified)

- **Due feed / water:** `care.lastFedDays` / `lastWaterDays`; `reasons` include `feed`/`water`;
  `feed_reserve_empty`/`water_reserve_empty` are surfaced even without a care ledger.
- **Pen cleaning:** `penCleaningDueDays` → reason `pen_cleaning_due`; overdue notice names
  `enablingTool: 'manage_livestock action=pen_cleaning'`.
- **Ration gap:** `get_herd_status.herdRationStatus.rationComplete/completeness` and
  `herdDiscipline` notice; `feed` returns `RATION_INCOMPLETE` with `missingComponents`.
- **Disease / quarantine:** `HERD_INFECTION`/`DISEASE_OUTBREAK` notices; `get_herd_status`
  `standstill`; gate `QUARANTINE_BLOCK` names `enablingTool: 'manage_livestock action:standstill_status'`.
- **Cold-wet piglets:** `newborn.coldWetRisk` (assessColdWetNewborn) + `HUSBANDRY_DISCIPLINE` message (creep chilled).
- **Manure / field risk:** `apply_manure` warnings (`winter_ban`, `frozen_ground`, `heavy_rain`,
  `setback_unknown`, `unsafe_freeboard`) and violation records; `get_mmp_status`.
- **Bunk readout gap:** `get_herd_status` uses `feedLot?.bunkCmPerHead ?? 0` → false
  `BUNK_CROWDED` (F-02). Fix restores parity with `herdWelfare`.

## Resolves enabling tool

Each sale-gate refusal includes `enablingTool`; `livestockSaleEnablingTool` maps codes:
`CLINICAL_SICK → manage_livestock action:treat`, `STANDSTILL_BLOCK`/`QUARANTINE_BLOCK →
manage_livestock action:standstill_status`, `CERTIFICATE_REQUIRED → manage_livestock action:movement`,
`DEADSTOCK_NOT_SALEABLE → husbandry_task action:dispose`, `IMMATURE_BATCH → manage_livestock action:feed`.
