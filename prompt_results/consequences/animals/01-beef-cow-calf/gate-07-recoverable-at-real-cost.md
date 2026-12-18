# Gate 7 - Recoverable at real cost

Verdict: **PARTIAL.** Feed, water, bedding, vet, colostrum, treatment, assisted calving and disposal
are reachable, bounded and charged once; recovery never erases history or restores full value for
free. Three paid actions fall short of what they advertise: `thaw` grants permanent heat for a
one-hour charge, health-programme diagnostics are record-only, and drenching clears no persisted
parasite burden.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` (`feed`, `water` with `waterAction`, `treat`, `colostrum`, `minerals`, `assist_birth`, `parturition`, `shelter`, `microclimate`, `clean_incident`, `remediate_pen`), `husbandry_task`, `manage_water`, `manage_predation` (`dispose`, `hygiene`, `install`), `manage_herd_work`, `schedule_health_programme`/`run_herd_diagnostic`, `issue_vet_script`, `dip_footbath` [source-verified] |
| Registration/availability predicate | Livestock domain active; some actions species-gated inside the handler [source-verified] |
| Handler | `registry-livestock.ts#feedLivestock`/`#waterLivestock`; `registry-livestock-husbandry.ts#treatLivestock`/`#assistBirthLivestock`/`#parturitionLivestock`; `registry-livestock-followups.ts#colostrumFollowup`/`#mineralsFollowup`/`#shelterFollowup`; `registry-livestock-parasites.ts#handleParasiteActions`; `predation.ts#chooseDisposalMethod`/`#checkBarnHygiene` [source-verified] |
| Engine mutation | Reserves (feed/water), health, condition, care ledger, colostrum counters, `treatments[]`, `breeding`, `head`, `incident`, `predation.beddingConditionPct` [source-verified] |
| Scheduler/Night caller | Costs post in the tool call; Night carries residual damage (stale bedding, untreated disease, disposal clock) [source-verified] |
| Persisted state | `feedReserveKg`/`ValueCents`, `waterReserveL`, `waterQuality.heated`, `healthPct`, `care.recentTasks`, `colostrum.calvesFed`, `treatments`, `movements`, `predation`, `incident` [source-verified] |
| Observation/alert | `get_herd_status` care/reserves/withdrawal/disposal; `HEALTH_DIAGNOSTIC`; `COLLATERAL_*`/`MINERAL_BALANCED` notices [source-verified] |
| Recovery action | Table below |
| Buyer/disposal gate | Treatment withdrawal blocks sale; disposal evidence clears deadstock; privileged actions stay in history [source-verified] |
| Ledger/NAV settlement | Each paid action posts a balanced entry to its expense account (feed, utilities, bedding, repairs, veterinary, professional_fees, losses, labor) plus cash; disposal via `chooseDisposalMethod` posts to `veterinary` [source-verified] |
| Evidence class | Source-verified; no runtime probe |

## Recovery actions, costs and once-only guards

| Action | Cost | Effect | Once-only guard | Residual damage |
|---|---|---|---|---|
| `feed` | inventory lot value + herd chore cap | adds feed reserve and value | lot debited once; care `feed` stamp once/tick | `feedQuality` overwritten from the lot; history kept |
| `water` fill | capped at one day need | adds water reserve | care `water` stamp once/tick | reserve cannot exceed one day |
| `water` test | 750c | writes `waterQuality` | none | **caller sets nitrate/salinity** (FB-17) |
| `water` treat | max(1,200c, 12c/head) | posts cost | none | no quality change is written - treat is cash-only (see gate 8 note) |
| `water` thaw | 1,800c | sets `heated:true`, `frozenFraction:0` | none | **permanent heat** (FB-08) |
| `water` repair | max(25,000c, basis x gain) | water system condition 100 | condition gain | ledger history |
| `husbandry_task` feed/water/bedding/clean/vet | published `CARE_TASK_SPECS` (vet 15,000c, vaccinate 5,000c, pen_cleaning 1,200c) | care stamp + health delta | `careTaskClaimedThisTick`, one recovery per day | health delta only, not full restore |
| `call_vet` | 8,000c x reputation multiplier + vet script (80,000c) | clears disease, +10 health | disease must exist | script expires in 7 days |
| `colostrum` | free (reserve from birth) | raises `calvesFed` | window-bound | missed window cannot be repaid |
| `drench` | 1,500c | +efficacy x 2 health, 48-tick withdrawal | treatment record | **parasite load unchanged** (FB-24) |
| `treat` | no cash; withdrawal | treatment record, halves spread | record per call | withdrawal blocks sale; under-dose selects resistance |
| `assist_birth` | jack/vet/section fee (`ASSIST_FEES_CENTS`) | calving or calf loss | one birth consumed | dam health -3..-8 or -5 |
| `parturition` | free | +litter head | breeding reopens | **bypasses dystocia/loss** (FB-10) |
| `manage_predation dispose` | render 1,800c / compost 400c / bury 600c | records dispose duty, sets method | one dispose task per call | pairing evidence can be evicted (FB-29) |
| `manage_predation hygiene` | 1,200c + bedding/clean | bedding 95, pest reroll | per call | history kept |
| `clean_incident` | per point | lowers incident severity | ledger once-key per phase | residual history kept |
| `remediate_pen` | 3,500c | bedding 95 | ledger once-key per phase | mortality/disease/movements keep |

Recovery is never free: the only no-cash actions (`colostrum`, `treat`, `parturition`) are bounded by
a window, a withdrawal, or a risk bypass that this audit records as a finding.
