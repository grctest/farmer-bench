# Stage 7 - Safety, PPE and health

Stage verdict: **Fully functional** technically.

PPE profiles exist and the applicator respirator is a hard binding gate, labour filings are tracked with deadlines and penalties, heat raises injury risk, and the hand's injury/illness state persists across Night passes.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| PPE profiles | [[src/farmbench/engine/labour-compliance.ts#PPE_PROFILES]] (132-170), including `applicator_respirator` (0.35 hazard factor).
| PPE gate | [[src/farmbench/engine/labour-compliance.ts#sprayPPEStocked]] (213-220) -> `PPE_REQUIRED` at spray activation (registry-work-order-activation.ts:491-520); `ppeStatus(state).factor` discounts injury hazard (labor-system.ts:296-306).
| Filings | [[src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS]] (20-24) incl. `pesticide_applicator_filing`; requirements with due days and penalties (51-126); Night pass `advanceLabourComplianceNight` (labor-system.ts:563).
| Heat | [[src/farmbench/engine/safety-system.ts#heatInjuryFactor]] (used at labor-system.ts:858-866).
| Injury | `rollInjury` (labor-system.ts:269-330); [[src/farmbench/engine/labor.ts#workerAvailable]] gates injured hands (470-484); recovery at Night (712-731).
| Health persists | `injury`/`illness` on `WorkerState`, validated by foundation invariants.

## Findings

None.
