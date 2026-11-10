# Implementation Holes — Remaining Work (Round 2)

**Status:** the Round-2 farm-management mechanics were largely landed by Rounds
3–5. The items below are the remaining gaps; implemented sections were removed
on 2026-11-09.

## Remaining

1. **Input depth.** Planting still chooses from the engine variety table rather
   than purchasing catalog variety SKUs with distinct traits/treatments, and
   saved-seed licensing/refuge checks are not wired into the plant path.
2. **Field-operation depth.** Planter depth/population calibration, replant
   economics beyond the provisional population factor, and full tillage-system
   distinction beyond residue remain open.
3. **Pest, weed and disease IPM.** Scouting and generic pressure exist, but
   per-pest degree-day/leaf-wetness epidemiology, species thresholds and full
   treatment economics are still absent.
4. **Livestock husbandry depth.** Pasture, growth, dairy and disease are now
   live; manure-storage capacity/freeboard pressure and deeper ration/BCS
   management remain.
5. **Bees and apiary economy.** Honey grades, extraction labour, dry storage,
   buyer standing, calibrated forage/geography and full lifecycle acceptance
   remain.
6. **Marketing and logistics depth.** Options/structured marketing and regional
   basis/export trade remain; elevator arrival processes and local basis still
   need calibration.
7. **Land and lease depth.** Crop-share/flex lease settlement and landlord
   improvement consent/termination terms remain.
8. **Money, tax, insurance and compliance depth.** Tax-form/depreciation
   detail, crop-insurance APH/plan/subsidy/appeal detail, lender counterparty
   standing/guarantor pricing, workers-comp and pollution riders remain.
9. **Labour depth.** Injury halting both field work and off-farm wages, plus
   foremen/crew structure and delegation, remain.
10. **Risk and spatial depth.** Compound disaster campaigns, infrastructure
    failures, supply-chain shocks, calibrated event frequencies, spatial hail
    swaths/frost pockets and full drift/buffer geometry remain.
11. **Information depth.** The farm-management software/alerts layer and full
    sensor outage/calibration behaviour remain.
12. **Calibration.** All values above remain provisional pending the M13-10
    external review and pilot bands.
