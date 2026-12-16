# Consequence audit 08 - unsellable output disposal and liability

## Scope
What happens to condemned, contaminated, spoiled, unsafe or otherwise unsellable output and the liabilities attached to it: disposal, donation, feed diversion, salvage and insurance through to fines, standing and NAV, with no cash mint and no laundering through a weaker outlet.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for standing/notice/insurance claims). Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Partially functional
The disposal/liability architecture is real: one unsound-lot gate shared by seven consumption outlets (`src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`), a single animal sale gate (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`), once-per-duty waste charges (`src/farmbench/engine/waste-system.ts#chargeWasteDuty`), a capped Night liability accrual (`#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`), capped insurance indemnity (`src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`), replay-safe donation ids (`src/farmbench/engine/community.ts#deriveDonationTransferId`) and one-keyed disposal postings. The cap is applied incompletely: the duty is stamped once per spill per year with `alreadyPostedCents: 0`, so the remainder of a large liability is never accrued. Waste duties also bypass the `payOrAccrue` pattern, driving cash negative instead of booking an explicit payable.

## Technical-support result
Sound in the sampled paths; no crash or double-post found.

## Economic result
Partially sound: liability can be under-posted and cash can go negative without an obligation record.

## Coverage caveats
Sampled disposal surfaces; no runtime replay.
