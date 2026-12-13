# Gate 7 - Recoverable at real cost

**Verdict: Pass.** Feed/water, brooder/litter chores, collection, thinning, treatment/vaccination, standstill and depopulation are reachable, bounded and charged once.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock feed/water/collect/treat/vaccinate`, `perform_species_chore check_brooder/manage_litter/collect_eggs/mortality_pickup`, `manage_poultry light/molt`, `schedule_health_programme`/`run_herd_diagnostic`, `report_disease`, `manage_livestock action=depopulate` |
| Registration/availability predicate | Flock live; species detail registered; cash and crew hours |
| Handler | `performSpeciesChore`, `feedLivestock`, `treatLivestock`, `startForcedMolt`, `depopulateFollowup` |
| Engine mutation | Reserves, litter, health, shell, product units, disease, head |
| Scheduler/Night caller | Tool posts; tick consumes later |
| Persisted state | Care stamps, species detail, treatments, batches, movements |
| Observation/alert | Alerts clear as state improves |
| Recovery action | See costs |
| Buyer/disposal gate | Withdrawal/quarantine persist after treatment |
| Ledger/NAV settlement | `labor`/`cash` chore cost, `feed`/`inventory`, `veterinary`/`cash`, egg revenue, indemnity |
| Exact source symbol | `performSpeciesChore` (`species-husbandry.ts:275`), `startForcedMolt` (`poultry.ts:587`), `depopulationPlan` (`livestock-reportable.ts`) |
| Evidence class | source-verified |

## Recovery economics

| Action | Cost | Effect | Once-only |
|---|---|---|---|
| Feed / water | inventory-backed | Tops one day of need | Care stamp per tick/day |
| `check_brooder` | 900 cents | Sets brooder temp and stamp | One per chore per phase |
| `manage_litter` | 1,400 cents | Litter +20, bedding stamp | One per chore per phase |
| `collect_eggs` | 700 cents | Books a graded, origin-stamped dozen lot from accrued units | One per day (stamp) and draw-through units |
| `mortality_pickup` | 1,200 cents | Deadstock handling stamp | One per day |
| `manage_poultry action=molt` | 2,500 cents | Resets persistency; shell -6 then +4 after 45 days | Per batch, `ALREADY_MOLTING` refused |
| `treat` with withdrawal | product-dependent | Reduces disease; blocks sale | Append-only record |
| `vaccinate` | 2,500 cents | Adds coverage only if the cold-chain roll passes | One record per 30-day interval |
| `depopulate` with indemnity | indemnity at published rate | Removes head under a reportable order | Explicit head count required |

Residual damage persists: shell quality and molt history stay on the batch, litter and stamps stay, and withdrawal continues to block egg sale after treatment.
