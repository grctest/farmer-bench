# Gate 6 — Observable and actionable

**Verdict: partially functional.** The status tool and notices disclose most failure states, but water shortage is not in the status readout, the repair price is misreported, and alerts are suppressed on a harvest-ready pond.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `get_fish_pond_status` (`*`), `get_observation`, `get_notices`, `manage_fish_pond` |
| Registration and availability predicate | `TOOL_REGISTRY`; `*` phase for reads |
| Handler | `crop-animal-expansion.ts#get_fish_pond_status`; `observe-alerts.ts` |
| Engine mutation | read-only for status; mutations through `manage_fish_pond` |
| Scheduler/Night caller | `advanceAquacultureNight` emits `POND_*` notices |
| Persisted state | `notices[]`; pond fields |
| Observation/alert | `POND_WATER_SHORTAGE`, `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE`, `POND_HARVEST_READY`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_SEASON`, `POND_CARE`; observation pond alerts + grade alert |
| Recovery action | `manage_fish_pond` (care/aerate/treat/repair), `harvest_fish_pond`, `get_lifecycle_duties` |
| Buyer/disposal gate | `fishOutletRefusalAlerts` on blocked lots |
| Ledger/NAV settlement | none from observation |
| Exact source symbol | `animal-enterprises.ts#fishPondStatus`; `observe-alerts.ts:2246-2325`, `:5658-5690`; `observe-views.ts:8038-8072` |
| Evidence class | `source-verified` |

## Notice -> enabling tool mapping (observe-alerts.ts)

| Code | Enabling tool | Resolves? |
|---|---|---|
| `POND_SEASON` | `get_lifecycle_duties` | yes |
| `POND_WATER_SHORTAGE` | `manage_fish_pond` | partial - care raises health but cannot change water supply (F-07) |
| `POND_MORTALITY` | `manage_fish_pond` | yes |
| `POND_HARVEST_READY` | `harvest_fish_pond` | yes |
| `POND_HEALTH_ALERT` | `manage_fish_pond` | yes |
| `POND_CARE_DUE` | `manage_fish_pond` | yes |
| `POND_CARE` | `manage_fish_pond` | yes |
| `POND_OXYGEN_ALERT` | `manage_fish_pond` | yes (text names phantom `aerate_fish_pond` - F-17) |
| `POND_DISEASE_ALERT` | `manage_fish_pond` | yes (text names phantom `treat_fish_pond` - F-17) |

## Earliest actionable observation per scenario

| Scenario | Earliest disclosure | Gap |
|---|---|---|
| Overstocking | `FINGERLING_CAP_EXCEEDED` refusal with `enablingTool: build_fish_pond` | none |
| Untreated neglect | `POND_CARE_DUE` (after 3 days) / `POND_HEALTH_ALERT` (health <60) / grade alert | grade alert fires every round even when healthy (`low`) |
| Oxygen crash | `POND_OXYGEN_ALERT` notice immediately + observation `pond:<id>:oxygen` (only if `!harvestReady`) | suppressed when harvest-ready (F-15) |
| Disease | `POND_DISEASE_ALERT` at >=50 + observation alert | suppressed when harvest-ready (F-15) |
| Water shortage | `POND_WATER_SHORTAGE` notice >5% | **not in `get_fish_pond_status` / observation**; points at `manage_fish_pond` which cannot fix it (F-07) |
| Harvest ready | `POND_HARVEST_READY` notice + `pond:<id>:harvest_ready` alert | `inSeason` readout disagrees with carry-over gate (F-18) |
| Repair need | `conditionPct` in status | repair quote published as 400c/pt vs 4,000c/pt actual (F-12) |
| Spill | no notice | no live path (F-11) |

## Caveats

- The observation grade alert text says "call manage_fish_pond to improve health" and carries a 3-day deadline, but never states the actual grade threshold (85/70).
- `POND_MORTALITY` can flood the 100-notice slice (F-23).
- `manage_fish_pond` drops the engine `enablingTool` on refusals (F-22).
