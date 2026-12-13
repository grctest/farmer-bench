# Gate 7 - Recoverable at real cost

**Verdict: Pass with a timing caveat.** Each damage channel has a reachable paid action that is guarded against same-tick/same-day repeats and preserves history. Colostrum is the one window that cannot be repaid after two days.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `husbandry_task` (`feed`, `water`, `bedding`, `clean`, `pen_cleaning`, `vet`, `deworm`, `vaccinate`, `inspect`, `dispose`); `manage_livestock` (`feed`, `water`, `treat`, `colostrum`, `assist_birth`, `pregnancy_check`, `call_vet`, `remove_manure`, `clean_incident`, `remediate_pen`); `rotate_pasture`, `graze_paddock`, `heat_paddock_water`; `schedule_health_programme`/`run_herd_diagnostic`; `manage_herd_work` |
| Registration/availability predicate | Herd exists; cash and crew hours sufficient; skill/certification for some actions |
| Handler | `recordCareTask` (`src/farmbench/engine/care.ts:517`), `creditCareReserves` (`:616`), `treatLivestock`, `assistBirthLivestock`, `colostrumFollowup`, `applyRoutineProcedure` |
| Engine mutation | Care stamps, reserves, `healthPct`, `treatments`, `breeding`, `colostrum`, `procedures`, incident points |
| Scheduler/Night caller | Care is posted by the tool; the tick consumes the stamps on later Nights |
| Persisted state | `care.lastFed*/lastWaterCheck*/lastBedding*/lastVet*/lastInspection*`, `recentTasks` (bounded 20), `feedReserveKg/ValueCents`, `waterReserveL`, `treatments`, `breeding`, `colostrum`, `procedures`, `fireDamage`/`spillContamination` |
| Observation/alert | Care reasons clear as stamps update; withdrawal countdown published in sale readouts |
| Recovery action | Each row; costs are published below |
| Buyer/disposal gate | Recovery does not clear withdrawal or quarantine; the gate still refuses until they lapse |
| Ledger/NAV settlement | Feed: `feed` debit / `inventory` credit (`care.ts:685-693`); vet: `veterinary`/`cash`; treatment: `veterinary`/`cash`; assist: `veterinary`/`cash`; procedures: `veterinary`/`cash` |
| Exact source symbol | `recordCareTask`, `careTaskClaimedThisTick`, `careTaskClaimedThisDay`, `creditCareReserves`, `assistBirthLivestock` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:762-928`), `giveColostrum` (`src/farmbench/engine/livestock-nutrition.ts:434`) |
| Evidence class | source-verified |

## Published recovery economics

| Action | Cost | Effect | Once-only guard |
|---|---|---|---|
| `husbandry_task feed` | inventory-backed feed | Tops the reserve to one day of need (capped) | `careTaskClaimedThisTick`; health credit suppressed on same-day repeat (`careTaskClaimedThisDay`) |
| `husbandry_task water` | labour + working source gate | Tops water to one day of need (drought multiplier) | same |
| `husbandry_task bedding/clean` | labour | Resets bedding age | same |
| `husbandry_task vet` | 15,000 cents | +5 health, records diagnostics | same |
| `manage_livestock action=assist_birth` | jack 3,000 / vet 12,000 / section 35,000 cents | Forces calving; jack can lose the calf, section saves it at dam health cost 5 | requires bred and `daysBred >= gestationDays - 7` |
| `manage_livestock action=colostrum` | consumes banked colostrum | Raises `calvesFed`, lowers neonatal mortality | only inside `COLOSTRUM_WINDOW_DAYS = 2` |
| `manage_livestock action=treat` | product-dependent | Clears mastitis only at a curing dose; posts withdrawal | treatment record is append-only |
| `manage_herd_work action=run_drench_session` | 2,000 cents + 3 h | FEC-directed drench with resistance accumulator | one session per booking |
| `manage_livestock action=remove_manure` | manure-handling economics | Clears stored manure kg | requires `manureKg > 0` |
| `manage_livestock action=clean_incident` | per-point charge | Removes fire/spill points with residual history | one claim per phase |
| `husbandry_task dispose` | 2,500 cents | Pairs with death movements; clears deadstock sale gate | `pairedDisposalClear` |

Residual damage is preserved: procedures and treatment records are append-only, cull class and BCS history remain, and health recovery is suppressed while a penalty or starvation is active (`src/farmbench/engine/livestock.ts:306-314`). A missed colostrum window cannot be repaid later because `giveColostrum` returns `allowed:false` once `windowOpen` is false (`livestock-nutrition.ts:450-459`).
