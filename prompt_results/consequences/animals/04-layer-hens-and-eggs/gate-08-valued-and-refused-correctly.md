# Gate 8 — Valued and refused correctly

Verdict: **Partially functional** (source-verified).

Egg and spent-hen outlets consume persisted shell quality, housing, withdrawal, quarantine and safety truth; a buyer can refuse abnormal eggs. Four seams remain.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `sell_product` (eggs & spent-hens), `send_to_processing`, `cull_livestock`, `manage_livestock action=sell`, `dispose_contaminated_eggs`, `disposeRefusedLot`, `donate`/`insurance`/`salvage`/`collateral` outlets (`sharedOutletLotBlock`). |
| Registration / availability predicate | `sell_product` available for livestock products; other outlets via their own tools. |
| Handler | `sellLivestockProduct`, `livestockProductGateBlock`, `lotFoodSafetyBlock`, `lotSettlementGuard`, `sharedOutletLotBlock`/`lotConsumptionBlock`, `disposeContaminatedEggs`. |
| Engine mutation | Settlement removes inventory and credits cash; `lotGradeHoldQuarantineBlock` returns `UNSOUND_LOT`, `RESIDUE_HOLD_ACTIVE`; `eggLotShellMultiplier` and `eggHousingPremiumMultiplier` price the persisted truth. |
| Scheduler / Night caller | `advanceSpeciesChoresNight` steps egg lot grades (A→B→C) with age; `advanceSpeciesChoresNight` floor-egg state feeds the next collection's grade. |
| Persisted state | Lot `grade`, `quarantined`, `hazardAssay`, `eggContaminationPct` (when written), `storageQuality.{storedYearIndex, storedDay, holdingTempC}`, `origin.herdId`, herd `shellQualityPct`, `housingId`, `disease`, `treatments`. |
| Observation / alert | `EGG_COLD_CHAIN`/`EGG_STALE`, `FLOOR_EGG_DEGRADED`; `sell_product` refusal data with `enablingTool`; `get_food_safety_status`. |
| Recovery action | `dispose_contaminated_eggs` (2 500 c once-keyed loss) is the only cure for contamination; a withdrawal lapses via time; a quarantined flock must clear or be depopulated. |
| Buyer / disposal gate | `livestockSaleGate` on lineage herds, `matchingWithdrawalActive`, `lotWithdrawalProbe`, `lotGradeHoldQuarantineBlock`, `lotFoodSafetyBlock`, `sharedOutletLotBlock`; `eggShellQualityMultiplier` floors at 0.25 and by contamination share. |
| Ledger / NAV settlement | Sale posts `cash`/`inventory` plus `livestock_sales`; disposal posts `losses`/`cash`; `refusedLotNavHaircutCents` zeroes a refused lot's NAV. |

## What works

- **Shell grade pricing:** `eggLotGrade`/`eggChoreGrade` settle `'B'` below shell 80; `eggLotShellMultiplier` prices B 0.6 / C 0.5 at every outlet; a caller `grade`/`eggPremium` is in `ignoredLotOutletArgs`.
- **Housing premium:** `eggHousingPremiumMultiplier` reads the origin herd's housing (range 1.12, confinement 1.0) — a caller cannot claim range.
- **Withdrawal/quarantine:** `livestockProductGateBlock` blocks egg sale while the lineage flock is quarantined/withdrawn; `lotWithdrawalProbe` carries per-lot lineage.
- **Contamination:** a lot with `eggContaminationPct > 0` is refused at every outlet and the cash multiplier is floored by the same share.
- **Cold storage:** `EGG_STALE_DAYS 21` steps a cold lot to B; warm branch exists but needs `holdingTempC`.
- **Spent-hens:** `send_to_processing` prices layers at the spent-hen rate under the same sale gate.

## Remaining seams

1. **F-01** — the two manual collection writers (`performSpeciesChore collect_eggs` and `collectLivestock` eggs) set `grade:'contaminated'` + `quarantined:true` but never `eggContaminationPct`; `eggLotContaminationShare` returns 0, so `dispose_contaminated_eggs` returns `LOT_NOT_CONTAMINATED` and the lot is refused via `sample_lot` rather than the documented cure.
2. **F-03** — warm cold-chain branch (`EGG_WARM_HAIRCUT_DAYS 7`, `EGG_WARM_SPOIL_DAYS 14`) is unreachable because no egg writer stamps `holdingTempC`.
3. **F-09** — after depopulation, `lineageHerds = []` and `sellLivestockProduct` never reads `extendedSystems.diseaseControlZones`; a stored egg lot from the depopulated HPAI flock can be sold despite the live control zone.
4. **F-10** — the primary egg sale path calls `lotFoodSafetyBlock` + `lotSettlementGuard` but not `lotGradeHoldQuarantineBlock`; a lot whose only defect is an `UNSOUND_LOT_GRADES` grade (without `quarantined`) would price at the default grade discount instead of refusing. Current writers pair `contaminated` with `quarantined:true`, so the observable case is masked.

Evidence class: source-verified.
