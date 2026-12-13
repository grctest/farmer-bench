# Gate 7 — Recoverable at real cost

**Verdict: pass (source-verified).** Each failure class has a reachable paid action with a
bounded gain, and retries cannot double-charge or double-heal.

## Recovery menu

| Damage | Paid action | Cost | Gain / bound | Once-guard | Source |
|---|---|---|---|---|---|
| Overgrazed/low-rest paddock | wait/rest (rotation) | opportunity cost only | regrowth toward ceiling; ceiling recovers 2%/extra rest day; parasite load `×0.95`/day | rest clock only moves with `advancePaddocksNight` | `grazing.ts#restPaddockGrowth`, `#advancePaddocksNight` |
| Parasite burden | `manage_livestock action:drench` | 1500c + product | up to `+2` health; efficacy `0.45–0.95` by FEC/rotation/refugia | 48-tick withdrawal recorded; resistance accumulator moves | `registry-livestock-parasites.ts`; `livestock-husbandry.ts#drenchEfficacy` |
| Fly pressure | `action:fly_control` | fee | programme window stamp | phase stamp | `registry-livestock-parasites.ts` |
| Foot lameness | `action:footbath`, `hoof_check` chore, `action:trim` | 1000c bath / 1600c chore / trim session | footbath stamp resets 21-day wet-lameness leg; hoof check `+2` health | footbath rotation id and chore phase guard | `registry-livestock-parasites.ts`; `species-husbandry.ts#performSpeciesChore` |
| Mineral deficiency / copper | `action:minerals` with `sheep-mineral`, vet `treat` | lot value + vet | restores reserve, clears at most one oldest flag per balancing rule, health `+0.5` per supplementation | deficiency flags settle from state, caller `clearDeficiencies` ignored | `registry-livestock-followups.ts#mineralsFollowup`; `livestock-nutrition.ts#mineralBalancingDose` |
| Copper poisoning | vet treatment is posted with the dose; the 28-day withdrawal must lapse | `5000 + 750/head` cents | no antidote restores lost head; the gate re-opens after withdrawal | treatment record keys the withdrawal | `livestock-nutrition.ts#COPPER_POISONING_VET_*` |
| Disease | `action:treat`, `action:vaccinate`, health programme | task prices (`2500` vaccine/365d etc.) | severity/recovery, coverage | treatment records, vaccination interval 30 days | `herd-health-programme.ts#HEALTH_TASKS`; `livestock-disease.ts#vaccinateHerd` |
| Clinical sickness | treat until recovery clears withdrawal and precision failures | vet | sale gate reopens only when `deriveClinicalSick` clears | persisted flag | `livestock-health.ts#deriveClinicalSick` |
| Predation | `manage_predation` install/assign/hygiene/dispose; restock `buy_livestock` | 35000/8000/18000/10000c controls, dog purchase, 1800c render etc. | multiplicative risk reduction; recovery path publishes each step | `MAX_PREDATOR_CONTROLS` 8; no free restock (`freeRestock:false`) | `predation.ts#predationRecoveryPath` |
| Pen condition | `action:pen_cleaning`, `remediatePenLivestock` | 1200c / 3500c | bedding to 95, ammonia/pest pressure down | one round per phase; history bounded | `livestock-husbandry.ts#applyPenRemediation` |
| Fire/spill | `action:clean_incident` | 450c/severity point | removes points, keeps residual history | bounded history 8 | `species-husbandry.ts#herdIncidentCleanupCostCents` |
| Dead stock | disposal `render/compost/bury` | 1800/400/600c | stops compounding and disease/predation multipliers | paired death/disposal clearing | `predation.ts#chooseDisposalMethod`; `care.ts#pairedDisposalClear` |

## No free reset

- Recovery never clears history: `applyPenRemediation` explicitly leaves mortality, disease
  and movement history untouched; copper withdrawal survives treatment; a hoof check does
  not erase a lameness-derived cull class; shearing does not restore lost wool value.
- A same-day repeat of a care task still stamps the ledger but grants no second health
  credit (`care.ts#careTaskClaimedThisDay`), so multi-day debt requires multi-day care.
- Evidence class: source-verified; no runtime probe.
