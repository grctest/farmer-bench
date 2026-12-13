# Gate 8 — Valued and refused correctly

**Verdict: pass at the outlets, partial in the grade helper (source-verified).**

| Truth | Outlets | Behaviour | Source |
|---|---|---|---|
| Withdrawal / quarantine / standstill / clinical sickness | `sell_product`, live sale, auction, processor delivery, cull, `send_to_processing` | every outlet calls `livestockSaleGate` first; stable refusal codes | `livestock-sale-gate.ts#livestockSaleGate` |
| Enabling tool | every refusal | `livestockSaleEnablingTool(code)` | `livestock-sale-gate.ts` (:123) |
| Pork carcass grade | auction, processor delivery, cull quote, markets processing | `swineCarcassGradeForHerd` from persisted weight/condition/health/quarantine; caller grade/weight reported ignored | `livestock-processing.ts#swineCarcassGradeForHerd` (:382); `registry-livestock-depth.ts`; `markets.ts` |
| Welfare | processor floor 50, live-sale discount/premium | `WELFARE_MINIMUM_STANDARD`; `welfarePremiumMultiplier`; `processorDeliveryAcceptance` | `livestock-welfare.ts`; `livestock-processing.ts#processorDeliveryAcceptance` (:964) |
| Processor capacity | processor delivery | persisted slot ledger refuses over-capacity before head removal | `livestock-processing.ts#withProcessorSlotBooking`; `#processorDailyCapacity` |
| Lot food safety / residue | product sales | `lotFoodSafetyBlock`, `livestockResidueTest` | `livestock-sale-gate.ts#lotFoodSafetyBlock`, `#livestockResidueTest` |
| Piglet product lot | `sell_product product=piglet` | mapped to swine; welfare premium per herd; lot grade from settled lot | `registry-livestock-sales.ts#speciesForLivestockProduct` (:139) |

## Seams

- `swineCarcassGrade`/`ForHerd` consume only `quarantined`, `weight`, `condition`, `health`; they do **not** read withdrawal, `clinicalSick` or welfare, while `processorDeliveryAcceptance` refuses withdrawal and clinical sickness and enforces the welfare floor. A withdrawn pig can therefore be graded `A` for pricing while delivery is refused (F-SW-02).
- `processorDeliveryAcceptance` still accepts `carcassGrade` from its input and echoes it (`grade: input.carcassGrade ?? 'A'`). Live callers pass state-derived grades and the multiplier does not use it, but the contract is caller-influenceable (F-SW-03).
- Aliases (`swine_finish`, `pig`, `hog`) are label variants; normalization reaches the same herd and the same gates (`calibrated-livestock.ts`:108,123).

Evidence class: source-verified; no runtime probe.
