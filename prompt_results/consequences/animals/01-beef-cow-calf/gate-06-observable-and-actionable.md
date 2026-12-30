# Gate 6 — Observable and actionable

## Verdict

**Partially functional.** Status, care, disease, withdrawal, child/nursery, health-programme, incident, and disposal previews are surfaced with enabling tools before many irreversible losses. The alert fan-in is incomplete for beef: generic reserve defaults and a default thermoneutral `tMinC=10` suppress the frozen-water alert, low water cover has no alert at all (F-04), `get_herd_health_status` reports farm-wide coverage (F-05), and `newbornCare` computes bedding age from `clock.day` (F-09).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `get_herd_status` (`herd_id`, `detail`, `cursor`, `limit`), `get_herd_health_status` (`herdId`), `get_livestock_movements`, and `buildObservation` snapshots; `manage_livestock` actions expose the matching recovery tools. |
| Registration / availability | `get_herd_status` requires live livestock; `get_herd_health_status` defaults to the first herd and names alternatives when several exist; `get_livestock_movements` is a livestock-domain read. |
| Handler | `herdStatusBase`/`buildObservation`; `herdCare` in `observe-views.ts`; `dueHealthTasks`, `herdHealthAlerts`, `healthProgrammeCoverage`; `careStatus`; `reserveAlerts`; notices from `advanceHerdForTick`; `disposalCompoundingPreview`. |
| Engine mutation | Read-only status helpers do not mutate state; of the alert sources, `herdWelfare`, `careStatus`, `reserveAlerts`, and `disposalCompoundingPreview` derive from persisted fields and do not write. |
| Scheduler / Night caller | Night emits the authoritative first notices (`CARE_OVERDUE`, `COLD_STRESS_DANGER`, `WATER_AVAILABILITY_LOW`, `DYSTOCIA`, `HERD_ATTRITION`, `PADDOCK_PARASITE_LOAD`, `DISPOSAL_COMPOUND`, `MATERIAL_VECTOR_EXPOSURE`); status reads consume the persisted values on the next call. |
| Persisted state | Status reads `feedReserveKg`, `waterReserveL`, `feedReserveValueCents`, `conditionScore`, `conditionScoreHistory`, `healthPct`, `disease`, `treatments`, `care`, `healthProgramme`, `colostrum`, `paddockId`, `incident`, and movement history. |
| Observation / alert | `get_herd_status` reports reserve cover days, frozen-water fraction from the live weather call, care reasons, withdrawal, treatment, colostrum, calving risk, and alerts. `buildObservation` includes `herdCare` with due reasons, bedding age, health penalty, withdrawal ticks, and diagnostics; `herdHealthAlerts` names `run_herd_diagnostic`; `predationAlerts` and `poultryAlerts` are included in the fan-in where applicable. |
| Recovery action | Feed/water alerts point to `manage_livestock action=feed` and `manage_water`; care points to `husbandry_task`; health alerts point to `run_herd_diagnostic`; incident alerts point to `clean_incident`; disposal alerts point to `husbandry_task action=dispose`. |
| Buyer / disposal gate | `get_herd_status` and `buildObservation` show the same persisted flags the sale gate consumes; `disposalCompoundingPreview` shows the would-be charge before the next Night. |
| Ledger / NAV settlement | Observation does not post ledger entries; `disposalCompoundingPreview` discloses the charge and `get_herd_status` reports `navCents` via `computeNav`/`weanedHerdNavCents`. |
| Exact source symbols | `src/farmbench/tools/registry/foundation.ts#herdStatusBase`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts#herdDetailView`; `src/farmbench/engine/care.ts#careStatus`; `src/farmbench/engine/livestock-reserves.ts#reserveAlerts`; `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks`, `#herdHealthAlerts`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundingPreview`; `src/farmbench/engine/observe-alerts.ts` (`newbornCare`). |
| Evidence class | `source-verified`; no runtime probe. |

## First-observable order

1. A feed/water shortfall is first visible as the reserve quantity and a Night `WATER_AVAILABILITY_LOW`/reserve notice, then as `careStatus` reasons and `get_herd_status` reserve cover; condition/health follow in the same Night tick.
2. A cold or wet newborn is first visible as `NOTICE-COLD-STRESS-DANGER` and the `herdDiscipline` cold/wet notice; `newbornCare` in the observation view exposes the newborn bedding/warmth context.
3. A fire/spill is first visible as `NOTICE-*` from `seedHerdIncidentsFromEvents`/incident consumption, then in `herd.incident` and the grade write-down.
4. A dead carcass is first visible as `HERD_ATTRITION` plus `disposalCompoundingPreview` when the severe deadline is crossed.

## Observation defects

- **F-04:** `domainObservationAlerts` calls `reserveAlerts(state)` with no options. `reserveAlerts` defaults to 5 kg/head/day, 30 L/head/day, and `tMinC=10` under a 3-day feed alert threshold; it emits no low-water alert by day cover, and the default `tMinC` makes `frozenWaterFraction` zero. A 6-head beef herd at 120 kg feed has true cover 1.67 days but is reported against the 5 kg generic rate (4.0 days) and so is not flagged. The same 5 kg / 30 L defaults are also used in `observe-alerts.ts` for `feedShare`/`waterShare`/`hungerTier`/`thirstTier`.
- **F-05:** `get_herd_health_status` returns the farm-wide `healthProgrammeCoverage(state)`, not the selected herd's coverage; the opening layer herd can therefore mask or dilute the beef herd's programme.
- **F-07:** `careStatus` only adds the `bedding` reason when `lastBeddingDays` is non-null, so a never-bedded beef herd raises no bedding alert even when pen bedding is stale.
- **F-09:** `newbornCare` computes `beddingAgeDays` and `beddingDry` as `clock.day - herd.care.lastBeddingDay` instead of an absolute year-day ordinal, so a December→January rollover produces a negative difference (clamped to 0 by `Math.max(0, …)`) and reports stale bedding as fresh, alongside `beddingDry = true`.
