# Verification — welfare-premium farmer

## What was run

No application execution: no `bun test`, no check chain, no CLI command, no dispatcher probe, no live provider. **Runtime behavior is not re-probed.** Findings are **source-verified**; reference statements are **committed-artifact**/**historical**.

## Source-verified checks

| Check | Result | Citation |
|---|---|---|
| Registry uniqueness / visibility / schemas | Pass | `src/farmbench/tools/registry.ts:578,635,714,736,802` |
| Dispatcher validation, alias normalization, idempotency | Pass | `dispatcher.ts:832,1416-1438`; `tool-validation.ts:39`; `registry-types.ts:325` |
| Care feed inventory-backed + balanced ledger | Pass (WP-01 closed) | `care.ts#creditCareReserves:456-520`; `animal-care.ts:456-507` |
| Housing/stocking tick callers live | Pass | `livestock-tick.ts:958-970`; `livestock-reserves.ts:361` |
| Premium multiplier shared by sale paths | Pass | `livestock-welfare.ts:69`; `registry-livestock-sales.ts:827`; `livestock-processing.ts:771,854` |
| All-outlet sale gate | Pass | `livestock-sale-gate.ts#livestockSaleGate:274` |
| Processor pickup welfare input | Fail (WP-04) | `livestock.ts:622-635` |
| Duplicated welfare floor | Fail (WP-03) | `livestock-health.ts:289`; `livestock-processing.ts:276` |
| Real welfare counterfactual | Fail (WP-02) | `lifecycle-drivers-environmental.ts:1191` |

## Symbol status

All section-4 named symbols resolve in current source, including `welfareBand`, `welfarePremiumMultiplier`, `WELFARE_MINIMUM_STANDARD`, `herdWelfare`, `farmWelfare`, `farmMeetsWelfareStandard`, `transportWelfare`, `CARE_TASK_SPECS`, `daysSinceFed`, `careStatus`, `careDutyCoverage`, `herdIsNeglected`, `herdDiscipline`, `dystociaAtCalving`, `dystociaRisk`, `shearingYield`, `shearReliefActive`, `applyRoutineProcedure`, `HOUSING_GUIDE_MATRIX`, `HOUSING_KINDS`, `HOUSING_FULL`, `checkHousingCapacity`, `AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `grazingDaysAvailable`, `sellLivestockProduct`, `livestockSaleGate`, `processorDeliveryAcceptance`, `processorTransportSettlement`, `processorPickupFromSale`, `auctionSale`, `buildObservation`, `herdDecisionProjection`, `noticeEnablingTool`, `namedDeadlines`, `postLedgerEntry`, `computeNav`, `assertStateInvariants`. No absent symbol recorded.

## Limitations

- Source-only analysis can establish duplicated authority and proxy lanes; it cannot establish profitable welfare premiums over a season.
- Filesystem reads intermittently returned `Input/output error`; every cited line was re-read until clean. No claim rests on a failed read.
