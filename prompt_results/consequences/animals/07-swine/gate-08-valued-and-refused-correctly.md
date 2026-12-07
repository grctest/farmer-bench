# Gate 8 — Valued and refused correctly

Verdict: **Partial** (grade and gate disagree on withdrawal/clinical sickness).

| Trace field | Value |
|---|---|
| Pork grade | `swineCarcassGrade` (livestock-processing.ts:357): quarantined → `processing`; demerits for condition<2.5/health<85, condition<2/health<70/weight≤0, and weight<0.8×market; ≥2 → `C`, 1 → `B`, else `A` (:374-378). |
| Processor gate | `processorDeliveryAcceptance` (:964) refuses clinical sickness (:968-970), quarantine (:971), **withdrawal** (:972), welfare <50 (:973), weight bounds and slot capacity (:976-998). |
| Grade/gate mismatch | `swineCarcassGradeForHerd` (:382-390) passes only `quarantined`; a withdrawn or clinically sick pig can still grade `A`. |
| Caller label | `grade: input.carcassGrade ?? 'A'` (:1022). |
| Welfare floor | `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (:481). |
| Cull/auction | `cullSettlementCents` (:589), `auctionSale` (:677). |
| Evidence class | **source-verified**. |
