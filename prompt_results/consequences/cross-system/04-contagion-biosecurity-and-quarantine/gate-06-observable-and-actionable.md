# Gate 06 — Observable and actionable

## Verdict

**Partial** (source-verified). The observation view exposes sale-gate state, withdrawal countdown, standstill and outbreak with enabling tools; disease and standstill alerts appear before a sale. Some alerts lack explicit deadlines and the event outbreak has no persisted state to surface.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`), `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:148`), `get_notices`, `get_livestock_movements` (`:184`), `get_food_safety_status`, `get_apiary_quality` (`:200`), `get_waste_status`. Read-only, phase `*`. |
| Registration and availability predicate | Always available reads; pagination caps (`get_herd_status` 25 rows, notices bounded slice). |
| Handler | `buildObservation` (`src/farmbench/engine/observe.ts:6701` assembled at `:6549`); `herdDecisionProjection` (`src/farmbench/engine/observe-alerts.ts:4979`); `enterpriseAlerts` (`:2139`); `domainObservationAlerts` (`:3418`); `apiaryStorageAlerts` (`:3080`); `observe-views.ts#herdDetailView` and `observe-views.ts` disposal slice (`:2337-2380`). |
| Engine mutation | None (pure projections from persisted state). |
| Scheduler / Night caller | Notices are appended by Night ticks (`src/farmbench/engine/livestock-tick.ts` — `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE`; `src/farmbench/tools/livestock/registry-livestock-followups.ts` — `AVIAN_EVASION`, `EVASION_SPREAD`; `src/farmbench/engine/waste-system.ts` — `WASTE_INSPECTION`). |
| Persisted state | `HerdState.disease`; `treatments`; `quarantineUntilDay`; `materialVectorEpisodeIds`; `healthEpisodes`; `diseaseControlZones`; `inventory[].lotHoldUntilTick`/`residueTestResult`; `apiary[].honeyWithdrawalUntilTick`. |
| Observation / alert | `alerts[]`: `herd:{id}:attrition_risk` (severity high, tool `get_herd_status`), `hpai:{id}:report` (high, `manage_livestock action:report_disease`), `withdrawal:{id}` (default medium, `get_herd_status`), `biosecurity:standstill:{id}` (high, `get_livestock_movements`), `apiary_hold:{colony}:{tick}` (medium/low, `get_apiary_quality`), `apiary_taint:{colony}:{grade}`; `herd.detail.disposal` slice with `deadlineHours`, `hoursRemaining`, `overdue`, `warningBand`. |
| Recovery action | `get_herd_status`, `manage_livestock action:report_disease`, `manage_livestock action:treat`, `manage_livestock action:standstill_status`, `get_livestock_movements`, `get_apiary_quality`, `get_food_safety_status`. |
| Buyer / disposal gate | Observation only; the authoritative refusal stays `livestockSaleGate` / `lotConsumptionBlock`. |
| Ledger / NAV settlement | None in alert layer; `settlementBasis` marks persisted vs advisory (`src/farmbench/engine/observe.ts:6560-6585`). |
| Exact source symbols | `herdDecisionProjection`, `noticeEnablingTool`, `buildObservation`, `apiaryStorageAlerts`, `enterpriseAlerts`, `domainObservationAlerts`. |
| Evidence class | `source-verified` |

## Observations present

- `herdDecisionProjection` returns `saleGate: { allowed, code, attributionCapped, attributionCapHead }`, `withdrawal: { ticksRemaining, blocked }`, `standstill: { daysRemaining, quarantined }`, and `outbreak: { pathogen, severity, daysRemaining, quarantined, basis: 'persisted-state', withinHerdPrevalencePct, enablingTool: 'manage_livestock' }` (`src/farmbench/engine/observe-alerts.ts:5370-5398`).
- `herdDetailView` names the blocking treatment and days remaining from `herdWithdrawalClocks` (`src/farmbench/engine/observe-views.ts`); withdrawal detail is preserved by the observation transform.
- HPAI alert names `REPORTABLE_STANDSTILL_DAYS` and the control zone miles and points at `manage_livestock action:report_disease` then depopulate (`src/farmbench/engine/observe-alerts.ts:2217-2230`).
- `apiaryStorageAlerts` distinguishes the taint grade and the hold countdown by id and enabling tool (`:3080-3132`).

## Observation gaps

1. **No explicit disease deadline** — `attrition_risk` and `outbreak` expose `daysRemaining` but the alert itself has no `deadlineDay`; the withdrawal alert has no `daysRemaining`/treatment id in the alert row (it is in `herd.detail`).
2. **No dead-stock alert in the alert stream** — the disposal clock is only an `observe-views` sales slice; the Night `WASTE_INSPECTION` notice appears after the deadline, not as a pre-deadline `alerts[]` entry.
3. **Event outbreak invisible** — since `livestock_disease` does not write `herd.disease`, no `attrition_risk`/outbreak projection is emitted from it.

