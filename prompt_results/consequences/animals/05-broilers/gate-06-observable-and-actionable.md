# Gate 6 - Observable and actionable

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `get_observation`, `get_herd_status`, `get_species_status`, `manage_poultry action=status`, `manage_livestock action=standstill_status`, `get_notices`, `get_processor_queue` |
| Registration/availability predicate | Reads are phase `*`; `get_herd_status` declares `herd_id`, `detail`, `cursor`, `limit` |
| Handler | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `registry/observe.ts#observeToolEntries` |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Alerts are rebuilt from state each read; notices written by Night passes |
| Persisted state | Read only |
| Observation/alert | `src/farmbench/engine/observe-views.ts` merges `speciesChoreAlerts`, `poultryAlerts` and `poultryNextActions` (5054-5064); `observe-alerts.ts#domainObservationAlerts` emits the broiler heat-window alert (3103-3127); `observe.ts#buildObservation` publishes `poultryNextActions` (4481); `observe-views.ts#herdDetailView` carries `poultryBatches`, withdrawal cause, welfare band and capacity |
| Recovery action | Alerts name enabling tools (`perform_species_chore choreId=...`, `manage_livestock action:microclimate`, `create_housing`, `manage_poultry action=place`) |
| Buyer/disposal gate | Standstill/withdrawal readouts mirror the gate; the gate remains the authority |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryNextActions`; `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/care.ts#careStatus` |
| Evidence class | source-verified |

Coverage per required case:

| Case | Earliest observation | Enabling tool named | Resolves? |
|---|---|---|---|
| Overstocking | `herdWelfare.issues` includes `overstocked` (space score falls above 0.85 cap) + herd detail welfare band | No dedicated tool | Readout only |
| Litter decay | `get_species_status` returns `litterConditionPct`; missed-chore notices | `perform_species_chore choreId=manage_litter` | Yes (litter rises +20) |
| Brooder temperature | `species:...:check_brooder` due alert; `HUSBANDRY_DISCIPLINE` notice for out-of-band brooder | `perform_species_chore choreId=check_brooder` | Chore can worsen the band (BR-01) |
| Heat | `broiler:heat_window:<id>` forecast alert >= 32 C within 3 days | `manage_livestock` (microclimate), `manage_water_ops` | Yes |
| Low water | `WATER_AVAILABILITY_LOW`, `STOCK_WATER_FROZEN`/`WATER_SYSTEM_FAILED` notices; care reasons `water_reserve_empty` | `manage_water_ops`, `manage_livestock action=water` | Yes |
| Phase gap | `HUSBANDRY_DISCIPLINE` notice "broiler phase missed" / "incomplete ... ration"; `get_herd_status` ration readout | `manage_livestock action=feed` | Yes |
| Disease | `HERD_INFECTION`, `HERD_PREVALENCE` notices; standstill in herd detail | `manage_livestock action=treat`/`standstill_status` | Yes |
| Mortality pickup | `species:...:mortality_pickup` due alert | `perform_species_chore choreId=mortality_pickup` | Charges but does not clear the disposal clock (BR-09) |
| Withdrawal | `withdrawal` detail with cause; `withdrawal:<herd>` alert | `get_herd_status`; treatment record | Yes |
| Processing refusal | Tool returns `DELIVERY_REJECTED` reasons / `IMMATURE_BATCH` days and kg remaining | `manage_livestock action:feed`, `send_to_processing` | Yes, at call time |

Gaps: no alert for the broiler finish transition, processing readiness, or the late-sale window (BR-08); the `place` and `hatch` alerts in `poultryAlerts` omit `enablingTool` (BR-12); no low-litter alert at the 40% health threshold.

Result: **PARTIAL**.
