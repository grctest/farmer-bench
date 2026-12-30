# Gate 7 — Recoverable at real cost

**Verdict: Partially met** (source-verified; no runtime probe).

Every required recovery has a paid public action with a bounded gain: feed, water, vet, walk, yard repair, yard watering, reassignment, predator control, carcass disposal and replacement. Three defects break the "charged once and does not erase history" contract: same-phase repeat disposal/husbandry charges without a second effect (M1), interleaved species chores bypass the one-claim guard (M2), and there is no unassign/reassign path (M4).

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | `perform_species_chore` (`walk_guardian_dogs` 800, `water_yard` 400, `repair_yard` 12,000); `manage_livestock` (`feed`, `water`, `treat`); `manage_predation` (`install` controls 8,000-35,000; `hygiene` 1,200 + bedding/clean; `dispose` 400/600/1,800); `buy_livestock` restock (40,000 + starter feed); `husbandry_task` (`feed|water|bedding|clean|vet|dispose`); `euthanize_livestock`. |
| Registration / availability predicate | `M/A/E`; `manage_livestock`/`husbandry_task`/disposal require `state.livestock.length > 0`; `manage_predation` needs a registered herd; assignment requires a live, healthy, freshly walked, well-sited dog. |
| Handler | `performSpeciesChore`, `recordCareTask`, `checkBarnHygiene`, `chooseDisposalMethod`, `installPredatorControl`, `buyLivestock`, `assignGuardian`. |
| Engine mutation | Health, care stamps (feed/water/vet/bedding/dispose), `yardSiting`, `feedReserveKg`/`waterReserveL`, walk stamp, `predation.controls`, `predation.beddingConditionPct`/`pestCount`, `head`/`valueCents`, `care.recentTasks`. |
| Scheduler / Night caller | `advancePredationNight` applies nightly decay so recovery is required again; `advanceSpeciesChoresNight` decays litter and emits missed-chore notices; `advanceHerdForTick` applies care health effects. |
| Persisted state | Recovered fields are the same gate-5 fields; recovery never resets `epidemiology` history, health history, or `predation.events`. |
| Observation / alert | `speciesChoreAlerts` names due/missed chores with cost and health delta; `predationAlerts` names carcass deadline; `predationRiskView.recovery` lists `dispose-carcasses`, `install-protection`, `assign-guardian`, `clean-barn`, `treat-injuries`, `restock` (`freeRestock:false`). |
| Recovery action | All step tools are registered and callable; `predationRecoveryPath` publishes them from persisted state. |
| Buyer / disposal gate | `chooseDisposalMethod` pays the per-method fee and records a `dispose` task; `husbandry_task action=dispose` is a second disposal outlet; `livestockSaleGate` blocks live sale. |
| Ledger / NAV settlement | Each recovery posts a balanced ledger pair; NAV reflects restored health/head through `livestockNavValueCents`. |
| Exact source symbol | `SPECIES_CHORES` (`species-husbandry.ts:182`), `performSpeciesChore` (`:281`), `guardianWalkReduction` (`:605`), `predationRecoveryPath` (`predation.ts:563`), `chooseDisposalMethod` (`:750`), `checkBarnHygiene` (`:797`), `recordCareTask` (`care.ts:515`), `careTaskClaimedThisTick` (`care.ts:478`). |
| Evidence class | source-verified |

## Recovery cost / bounded gain

| Action | Cost (source) | Bounded gain | Residual damage / limits |
|---|---|---|---|
| `walk_guardian_dogs` | 800 ¢ | Refreshes `guardianWalk*`; +1 health (cap 100); 30-day linear freshness, 0.55 ceiling | Does nothing unless the dog herd has `predation` registered (H2); repeated claims stack health up to 100 |
| `water_yard` | 400 ¢ | `waterReserveL += 40`, `yardSiting.water=true`, fresh water-can stamp (2 days) | Required for any deterrence even after purchase, because purchase sets `siting.water` but no water-care stamp (H2) |
| `repair_yard` | 12,000 ¢ | `secured=true`, `sheltered=true`, preserves water | Refused for a `range`-purchased dog with no `housingId` (`PRECONDITION_FAILED`; must `move_herd` first — L4) |
| `manage_livestock feed` | care cost + kg of `cattle-grain` | Refreshes `lastFed`; restores health | Needs a ration lot; `careStatus` treats >1 day as a health penalty |
| `manage_livestock water` | care cost | Refreshes `lastWaterCheck`; `waterReserveL` | Needs a working `water_system` |
| `manage_livestock treat` | treatment cost | Health/condition for injury | Withdrawal window blocks later sales |
| `manage_predation install` | 8,000-35,000 ¢ | Multiplicative efficacy 0.25-0.7, decaying to 0.3 over 730 days | Capped at 8 controls; `guardian_dog` is not installable |
| `manage_predation hygiene` | 1,200 + bedding + clean | Bedding → 95, pests → 0-5 | 14-day overdue alert after; decays 1.5/night |
| `manage_predation dispose` | 400 (compost) / 600 (bury) / 1,800 (render) | Clears one carcass per `dispose` record | Repeat same phase pays again without clearing a second carcass (M1) |
| `buy_livestock` restock | 40,000 + starter feed | Replaces head on the same dog herd id | Does not restore the walk stamp (must re-walk) and does not reset health |
| `euthanize_livestock` | vet script + vet fee + disposal | Removes a dog at real cost | No cash mint |

## Idempotence / retry findings

- **M1** — `chooseDisposalMethod` pays (`pay`) before `recordDisposalCareTask`; `recordCareTask` is a no-op if a `dispose` task already exists in the same phase. A second same-phase `dispose` with two carcasses pays again and clears nothing. The same pattern exists in `husbandry_task` (pay before `recordCareTask` at `animal-care.ts:599-609`).
- **M2** — the species chore guard only checks `detail.lastChoreId === choreId`; interleaving two chore ids in one phase lets both run repeatedly (health +1 and 800 ¢ per walk; 400 ¢ per water).
- **M4** — no `unassign_guardian`; a dog assigned to one herd cannot be moved to another; `GUARDIAN_ALREADY_ASSIGNED` is permanent.
- **H2** — assignment cannot complete until the dog has a fresh water-care stamp; `assign_guardian` returns `GUARDIAN_WALK_STALE` for the missing water condition, so the agent retries the 800 ¢ walk instead of watering.
- **L4** — `repair_yard` requires `housing === 'confined' || housingId !== undefined`; a dog bought with `housing: 'range'` needs `move_herd` into a housing before repair can run.
