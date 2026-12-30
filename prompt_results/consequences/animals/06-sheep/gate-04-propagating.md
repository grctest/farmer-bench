# Gate 4 — Propagating

**Verdict: Functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | `graze_paddock`/`move_herd` (paddock sharing), `manage_livestock action=minerals` (copper), `report_disease`/`vaccinate` (disease), `manage_predation` (guardians), `sell_product`/`send_to_processing` (buyers). |
| Registration / availability | Live handlers; cross-entity effects occur on the same Night/tick. |
| Handler | `advanceHerdForTick`, `advanceHerdDisease`, `advancePredationNight`, `mineralsFollowup`, `liveAnimalSaleGateBlock`. |
| Engine mutation | `PaddockState.parasiteLoad` is farm-shared; `neighbourIntroductionMultiplier` raises introduction risk for neighbouring herds; `predationIntroductionMultiplier` raises disease exposure from uncollected carcasses; `guardianHerdIds` is capped at `MAX_GUARDIAN_HERDS = 4`. |
| Scheduler / Night caller | `advanceHerdForTick` reads the shared paddock; `advancePredationNight` shares guardian dogs; `advanceHerdDisease` folds neighbour pressure. |
| Persisted state | `PaddockState.parasiteLoad`, `HerdState.disease`, `predation.events`, `treatments`, `copperDoseStamps`, buyer `counterpartyStanding`. |
| Observation / alert | `PADDOCK_PARASITE_LOAD`, `HERD_PREVALENCE`, `predationAlerts`, `DEAD_STOCK_OVERDUE`. |
| Recovery action | Rest/rotation shares the same paddock; `manage_predation assign_guardian` moves a dog; `vaccinate`/`treat`; `dispose`. |
| Buyer / disposal gate | Buyer standing and `processorDeliveryAcceptance` read the same herd state; a quarantined/withdrawn herd's lamb/cull lots are refused. |
| Ledger / NAV | No extra propagation invention: propagation moves state and downstream sales/NAV reconcile through the same ledger. |
| Exact symbols | `livestock-husbandry.ts#parasiteLoadForHerd`; `livestock-disease.ts#neighbourIntroductionMultiplier`; `predation.ts#uncollectedCarcassCount`; `livestock-cohorts.ts#saleGateForHerd`. |
| Evidence class | **source-verified**. |

## Propagation paths proved

1. **Paddock → every herd standing in it**: `parasiteLoadForHerd` reads the
   herd's persisted `paddockId` (or `housingId`) and returns the shared
   `PaddockState.parasiteLoad`; a second herd assigned the same paddock sees the
   same load. Overgrazing lowers the shared `forageCeilingKgHa`, reducing
   `pastureIntake` and winter ration for all grazing herds.
2. **Herd → lamb crop**: `advanceHerdGestation`/`dystociaAtCalving` derive lamb
   count from dam health/condition; a neglected dam produces fewer/weaker lambs;
   `saleGateForHerd` blocks the lamb lot while the herd is quarantined/withdrawn.
3. **Herd → neighbouring herds**: `neighbourIntroductionMultiplier` multiplies
   the annual disease risk; `predationIntroductionMultiplier` adds exposure from
   uncollected carcasses (`+0.5` attractance).
4. **Guardian dogs**: `assignedGuardianReduction` is one dog per herd and
   `MAX_GUARDIAN_HERDS = 4`; killing the dog herd clears a guardian walk stamp
   immediately (`advancePredationNight`).
5. **Buyers/processors**: `counterpartyStanding` and
   `processorDeliveryAcceptance` read the same herd welfare/health truth, so a
   troubled flock's refusal spreads to the sale/auction/processing path.

## Coverage caveat

No cross-farm water spill or neighbour-paddock pollution path exists beyond the
shared `PaddockState`; a chemical/fuel spill enters only through the shared
`herd.incident` (`chemical_spill` → health/condition/feed debit + grade
write-down for wool).

## Gate verdict

**Functional** — real propagation paths reach the lamb crop, neighbouring
paddocks/herds, guardian dogs and buyers.
