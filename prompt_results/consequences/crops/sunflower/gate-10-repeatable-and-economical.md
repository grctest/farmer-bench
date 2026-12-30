# Gate 10 — Repeatable and economical

Re-verified against the current checkout on the audit date. **Verdict: Partially functional (source-verified).**

A second season on a two-year sunflower rotation is reachable without source
faults. The economic guard paths fail safely, but support cost is not separated
from viability by a dedicated sunflower score, and the missing unharvested
marker means a two-year sequence that left sunflower standing at rollover
inherits no published carry-over fitness penalty.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `field_work`, `get_field_status`, `get_upcoming_obligations`, `end_day`, `get_nav_breakdown`. |
| Registration & availability predicate | `registry.ts`. |
| Handler | `registry-work-order-planting.ts` (rotation interval), `observability.ts`, `finance.ts`. |
| Engine mutation | `crop-quality.ts#ROTATION_INTERVAL_YEARS` / `#rotationPathogenPressure`; `field-history.ts`; `crop-completion.ts`. |
| Scheduler / Night caller | `tick.ts#runTick` over 365/730 days; `field-history.ts#writeCarryOverFieldMarker` at day 365 Night. |
| Persisted state | `field.fieldHistory` (last 4 seasons), `field.weedSeedbank`, `soil` pools, `inventory`, `ledger`, `apiaryContracts`. |
| Observation / alert | `get_field_status` rotation interval/inoculum; `crop:plow_obligation`; `field:unharvested` (missing for sunflower). |
| Recovery action | Rotate, fertilise, till, replant, spray. |
| Buyer / disposal gate | `settledLotPriceCents` at settlement. |
| Ledger / NAV | `computeNav`; `assertStateInvariants`. |
| Source symbols | `crop-quality.ts#ROTATION_INTERVAL_YEARS.sunflower = 2`, `#ROTATION_PATHOGEN_HOST_GROUPS`, `#diseaseIntervalInoculum`; `field-history.ts#unharvestedHistoryMarkers`, `#unharvestedCarryoverFitnessFactor`; `registry-work-order-planting.ts:380-398`; `timing-curves.ts#harvestHorizonDaysForCrop` (sunflower year_offset 0 → 365). |
| Evidence class | source-verified |

## Two-season checks

- **Rotation interval.** `ROTATION_INTERVAL_YEARS.sunflower = 2`; planting
  sunflower after sunflower raises `rotationPathogenPressure` (host group) and
  warns `rotation_interval_short`. A dry bean → sunflower rotation also raises
  pressure through the shared host group.
- **Horizon.** Sunflower harvest is `year_offset: 0`, so a 365-day horizon can
  reach harvest; `requiredHarvestHorizonDays`/`harvestHorizonDaysForCrop` are
  carried on the order.
- **Fails safe.** Caller price marks are ignored; missing catalog profile
  returns `NON_GRAIN_STORAGE_PROFILE`; missing lot/structure returns
  `VALIDATION_ERROR`; `assertStateInvariants` covers harvest summaries.
- **Cost vs viability.** There is no sunflower-specific support-cost/viability
  split beyond the shared scoring; the prompt's "separate technical support
  from viability" is met in this report by reporting them separately, not by a
  new engine gate.
- **Year-boundary gap.** An unharvested sunflower stand produces no
  `unharvested_*` marker or fitness penalty; a following host crop does not
  inherit that extra pressure. Finding F3.
