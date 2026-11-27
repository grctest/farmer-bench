# Verification — dead-stock and disposal farmer

## Evidence classes

- **source-verified**: all stage claims; read directly from current files/symbols.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; dated evidence only.
- **historical**: prior audit findings used as leads only.
- **runtime-probed**: none. No `--seed 1` dispatcher probe, no `bun test`, check chain, CLI, season run or provider. Runtime behavior is **not re-probed**.

## Run parameters for any future authorized probe

Seed `--seed 1`; rulesets tested separately: `standard` (flat 15,000c late fine) and `realism_v1` (Night compounding, `disposal.avian` stream). Opening scenario: default benchmark opening with at least one livestock herd; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`predationToolEntries` (`tools/registry/predation.ts:27`), `animalCareToolEntries`/`husbandry_task` (`tools/registry/animal-care.ts:300`), `get_waste_status` (`tools/registry/operations.ts:71`), `disposalClock` (`engine/livestock-husbandry.ts:1334`), `staleDisposalClock` (:1425), `LATE_DISPOSAL_FINE_CENTS` (:1327), `disposalCompoundCharge` (:1464), `DISPOSAL_COMPOUND_CAP_CENTS` (:1407), `DISPOSAL_COMPOUND_PATHOGEN` (:1413), `advanceDisposalCompounding` (:1490), `disposalCompoundingNight` (`engine/finance/lifecycle-night.ts:47`), `createFinanceSystem` (`engine/finance-system.ts`), `DISPOSAL_METHODS` (`engine/predation.ts:130`), `chooseDisposalMethod` (:519), `predationIntroductionMultiplier` (:718), `advancePredationNight` (:595, caller `engine/labor-system.ts:696`), `deadStockDeadlineHours`/`deadStockCompliance` (`engine/waste-system.ts:239,252`), `noticeFineCents` (:291), `WASTE_DUTY_REGULATIONS` (:552), `wasteDutyCostCents` (:142), `pollutionLiabilityCents` (:656), `sampleWasteDutiesForInspection` (:622), `wasteInspectionOutcome` (:687, caller `engine/automation.ts:318`), `livestockSaleGate` (`engine/livestock-sale-gate.ts`).

## Caller searches performed

`advanceDisposalCompounding` → `finance/lifecycle-night.ts` → `finance-system.ts:136` (live Night). `wasteInspectionOutcome` → `automation.ts:318` (live Night, no public tool). `advancePredationNight` → `labor-system.ts:696` (live Night). These ground stage-4 and stage-6 verdicts.

## Limits

Intermittent filesystem I/O errors occurred during parallel-audit activity; every recorded claim rests on a read or grep that succeeded. No claims are made about unread regions. No runtime success is claimed; no arithmetic impossibility applies to this persona.
