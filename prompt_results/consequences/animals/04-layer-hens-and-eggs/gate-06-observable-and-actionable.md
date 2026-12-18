# Gate 6 - Observable and actionable

**Gate verdict: PASS WITH GAPS** - every layer failure surfaces with cause, flock id and (usually)
a recovery hint before loss; two hints do not resolve to a registered tool.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_herd_status`, `get_species_status`, `manage_poultry action=status`, `manage_livestock action=standstill_status`. |
| Registration/availability predicate | `get_*` reads are phase `*`. |
| Handler | `buildObservation` merges the alert fan-in from `observe-views.ts`; `domainObservationAlerts` adds enterprise alerts; `speciesChoreProjection` feeds the species status. |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Notices are written at Night (`FLOOR_EGG_DEGRADED`, `EGG_COLD_CHAIN`, `EGG_STALE`, `HERD_INFECTION`, `HERD_PREVALENCE`, `HERD_ATTRITION`, `HERD_HUNGER_THIRST`, `WATER_AVAILABILITY_LOW`, `SPECIES_CHORE_MISSED`). |
| Persisted state | Read from herd/lot fields; no mutation. |
| Observation/alert | `speciesChoreAlerts` (`species:H-001:<chore>` and `:missed`, with `dueDay`, `choreId`, `enablingTool`), `poultryAlerts` (`poultry:light:*`, `poultry:shell:*`, `poultry:molt:*`, `poultry:place:*`, `poultry:hatch:*`), `poultryNextActions` (published as `Observation.poultryNextActions` via `observationPoultryNextActions`), `careStatus` reasons (`feed_reserve_empty`, `water_reserve_empty`, `feed`, `water`, `bedding`, `pen_cleaning_due`, `vet`, `inspection`), the layer heat-window alert in `domainObservationAlerts`, and the `eggLay`/`flock` detail view (`uncollectedEggs`, `layingHead`, `layMultiplier`, `daysToMolt`, `moltRecoveryRemaining`). |
| Recovery action | Named by the alert: `manage_livestock action=feed`, `perform_species_chore choreId=...`, `register_species_detail`, `manage_poultry action=light\|molt\|place`, `manage_livestock action=standstill_status`. |
| Buyer/disposal gate | Sale refusals carry `enablingTool` from `livestockSaleEnablingTool` (e.g. `QUARANTINE_BLOCK -> manage_livestock action:standstill_status`, `CLINICAL_SICK -> manage_livestock action:treat`). |
| Ledger/NAV settlement | None (observation). |
| Exact source symbol | `speciesChoreAlerts`, `speciesChoreProjection`, `poultryAlerts`, `poultryNextActions`, `careStatus`, `domainObservationAlerts`, `buildObservation`, `finalizeAlert`, `resolveEnablingTool`. |
| Evidence class | source-verified. |

## What is proven

- The earliest symptoms are disclosed before loss: an empty reserve is a `careStatus` reason on
  day 1 (`feed_reserve_empty`, `water_reserve_empty`), a due/missed chore is a `species:*` alert
  with due day and cost, low light and low shell quality are `poultry:*` alerts, uncollected
  eggs are published as `uncollectedEggs` plus a collect action at >= 12 units, and a heat
  window is forecast before egg output falls.
- Disease is disclosed with the flock id: `HERD_INFECTION` names pathogen and "herd
  quarantined"; `HERD_PREVALENCE` names before/after prevalence.
- Deadlines are visible where a gate holds the animal: standstill refusals publish
  `daysRemaining`, quarantine refusals publish the pathogen, withdrawal refusals publish ticks
  and the blocking treatment with a cause view.
- Sale-gate `enablingTool` values are normalized by `resolveEnablingTool`, and the chore
  projections expose `requires` and `dueDay`.

## What is not proven / gaps

- **Chore alert hints do not resolve.** `speciesChoreAlerts` emits
  `perform_species_chore choreId=<chore>`. `parseToolReference` only splits an embedded
  `action:`/`action=` suffix (`EMBEDDED_ACTION`), so the whole string is treated as the tool name
  and `validateRegisteredToolReference` reports `UNKNOWN_TOOL`; the `observe-views` alert fan-in
  does not validate or drop it, so observation carries an unresolved hint. Compare the resolved
  `perform_species_chore action=collect_eggs` form in the `eggLay` view. FB-LY-07 (Low).
- **`FLOOR_EGG_DEGRADED` has no `enablingTool` field**; the tool is named only inside the message
  text (`perform_species_chore chore=collect_eggs`).
- `HERD_INFECTION` carries no enabling hint; the recovery (`treat`/`call_vet`) is implied, and
  the sale refusal supplies the explicit tool later.
- No runtime observation was rendered; the fan-in and caps are read from source.
