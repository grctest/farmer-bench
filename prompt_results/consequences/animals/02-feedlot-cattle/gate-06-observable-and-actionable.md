# Gate 6 - Observable and actionable

**Verdict: Partially functional.** Reserve, care, health-task, withdrawal and processor-capacity state are disclosed with enabling tools. Ration-gap severity and pen-condition/manure decay are only weakly surfaced, and per-head hunger tiers are not published at all.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_herd_status`, `get_herd_health_status`, `manage_livestock action=processor_queue/reserves`, `get_livestock_guide` |
| Registration/availability predicate | Herd exists; full observability |
| Handler | `buildObservation`, `HerdObservation`, `observe-views`, `manageProcessorQueue` |
| Engine mutation | Read-only |
| Scheduler/Night caller | Notices pushed by the tick; alerts derived at read time |
| Persisted state | `notices`, `care`, `healthProgramme`, `predation`, `treatments`, `disease`, slot ledger |
| Observation/alert | `reserveAlerts` (`reserve:feed`, `reserve:water-frozen`, `reserve:condition`) with `enablingTool`; `herdHealthAlerts`; `welfare.issues` (`overstocked`, `crowded bunk`, `stale bedding`, `confined`); `withdrawal`; `standstill`; processor plan (`accepted`/`queued`/`deferredHead`/`overflowCode`) |
| Recovery action | Named on each alert |
| Buyer/disposal gate | The same state is echoed by sale refusals |
| Ledger/NAV settlement | Not applicable |
| Exact source symbol | `reserveAlerts` (`livestock-reserves.ts:765`), `herdHealthAlerts` (`herd-health-programme.ts:469`), `herdWelfare` (`livestock-welfare.ts:96`), `manageProcessorQueue` (`registry-livestock-depth.ts:98`) |
| Evidence class | source-verified |

## Earliest disclosure

| Hazard | Disclosure | Enabling tool | Resolves? |
|---|---|---|---|
| Low feed/water | `reserveAlerts` under 3 days (high under 1) | `manage_livestock action=feed`, `manage_water` | Yes |
| Frozen trough | `water frozen` alert plus `drinkableSharePct` | `manage_water`, `heat_paddock_water` | Yes |
| Crowded bunk | `welfare.issues` `crowded bunk` (from `assessBunkSpace`) | `feed` with adequate `bunkCmPerHead` or housing | Partly |
| Overdense pen | `welfare.issues` `overstocked` | `sell`, `move_herd` | Yes |
| Stale pen | `welfare.issues` `stale bedding` plus ammonia notice in discipline | `remediate_pen`, `remove_manure`, `checkBarnHygiene` | Yes |
| BRD | `HERD_INFECTION`, `HERD_PREVALENCE`, `standstill` | `treat`, `report_disease`, vet | Yes |
| Withdrawal | `withdrawal`/`withdrawalClocks` with cause | `treat` completion, time | Time |
| Processor capacity | queue `overflowCode: PROCESSOR_CAPACITY_OVERFLOW` | `processor_queue`, next day | Yes |
| Disposal clock | `disposalCompoundingPreview` (`foundation.ts:411,455`) | `husbandry_task dispose` | Yes |

## Gaps

- `herdDetailNutritionStatus`/`nutritionShareAlerts` have no caller (`livestock-reserves.ts:840,867`), so the per-head hunger/thirst tier roll-up is not published; `HERD_HUNGER_THIRST` only fires in non-herd detail (`livestock.ts:571-608`).
- Pen condition/manure decay is visible only as a welfare issue or ammonia discipline notice, not as a deadline or per-pen decay rate.
- There is no explicit ration-gap alert naming the missing components before `feed` is attempted; the `PRECONDITION_FAILED` response carries them only after the attempt.
