# Gate 6 - Observable and actionable

`get_fish_pond_status`, `POND_WATER_SHORTAGE`, `POND_MORTALITY`,
`POND_HEALTH_ALERT`, `POND_CARE_DUE` and `POND_HARVEST_READY` must disclose
cause, affected ids, deadline and an enabling tool before irreversible loss.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_fish_pond_status` (`crop-animal-expansion.ts:698-736`, phase `*`), `advance_aquaculture_night` (809-842), `manage_fish_pond` (737-808); notices surface through observation. |
| Registration and availability predicate | Unconditional; status is available in every phase. |
| Handler | `fishPondStatus` + `fishProvisionalPrice`; `PondObservation` projection (`observe-views.ts:5380-5410`). |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Notices are appended by `advanceAquacultureNight` (1033-1079) on the Night tick. |
| Persisted state | The status reads persisted pond fields; notices persist in `state.notices`. |
| Observation/alert | `POND_*` notice map (`observe-alerts.ts:4484-4492`); pond alert rows (1935-2015); lot refusal alerts (2598-2620). |
| Recovery action | `manage_fish_pond` for care/aerate/treat/repair; `harvest_fish_pond` for harvest; `get_lifecycle_duties` for the season. |
| Buyer/disposal gate | Lot refusal alert names the actual block code and `enablingTool` from `fishLotConsumptionBlock`. |
| Ledger/NAV settlement | None (read-only). |
| Exact source symbols | `fishPondStatus` (376-424), `advanceAquacultureNight` notices (1033-1079), `POND_*` enabling map (`observe-alerts.ts:4484-4492`), pond alerts (`observe-alerts.ts:1935-2015`), `fishOutletRefusalAlerts` (`observe-alerts.ts:2598-2620`), `PondObservation` (`observe.ts:1730-1764`). |
| Evidence class | source-verified. |

## What is disclosed

| Signal | Status tool | Observation alert | Enabling tool | Deadline |
|---|---|---|---|---|
| Water shortage | **No** (`waterShortagePct`/`waterDeliveredLToday` omitted from `fishPondStatus`) | `POND_WATER_SHORTAGE` notice | `manage_fish_pond` | none |
| Mortality | **No** count/field | `POND_MORTALITY` notice (generic; mass text unreachable) | `manage_fish_pond` | none |
| Health | `healthPct` | `POND_HEALTH_ALERT` + `pond:...:health` alert | `manage_fish_pond` | +3 days on the alert |
| Care due | last-care not published | `POND_CARE_DUE` notice | `manage_fish_pond` | none |
| Harvest ready | `harvestReady`, `daysPastMaturity`, late estimate | `POND_HARVEST_READY` + alert | `harvest_fish_pond` | `clock.day + daysRemaining` (0 once ready) |
| Oxygen | `oxygenPct` | `POND_OXYGEN_ALERT` + alert | `manage_fish_pond` (aerate) | +1 day on the alert |
| Disease | `diseasePressurePct` | `POND_DISEASE_ALERT` + alert | `manage_fish_pond` (treat) | +3 days on the alert |
| Grade | not on the status row (economics only); `PondObservation.grade` | `pond:...:grade:<grade>` alert | `manage_fish_pond` | +3 days |
| Structure condition | `conditionPct` (stale after harvest) | none | `manage_fish_pond` (repair) | none |
| Season | `inSeason` from day only | `POND_SEASON` on days 60/330 | `get_lifecycle_duties` | n/a |

## Gaps

- The status tool and `PondObservation` omit water shortage/delivered litres,
  worst-night mortality and last care, even though they are persisted
  (FB-FISH-10).
- `POND_MORTALITY` names no death count and points at `manage_fish_pond` even
  when the cause was water or oxygen.
- `POND_CARE_DUE`/`POND_HEALTH_ALERT` are suppressed once the pond is
  harvest-ready; only the grade alert remains.
- `inSeason` is the calendar window only, not `pondActionInSeason`, so a
  legal carry-over harvest reads as out of season on days 1-59.
- `conditionPct` reports 100 after harvest while the structure is worn
  (FB-FISH-08).

## Gate verdict

**Partially functional.** Every named notice exists, is registered with an
enabling tool and most have alert deadlines, but water shortage and mortality
severity are not readable from the status surface and structure condition has
no alert at all.
