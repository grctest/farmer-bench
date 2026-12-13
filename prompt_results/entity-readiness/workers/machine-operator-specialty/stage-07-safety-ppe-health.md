# Stage 7 - Safety, PPE and health

Stage verdict: **Fully functional** technically.

PPE is required for machine work and discounts injury hazard, labour filings have deadlines and penalties, heat raises injury risk, and injury/illness persist and remove availability.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| PPE gate | `machineOperation` -> `PPE_REQUIRED` when `ppeHazardFactor(state) >= 1` (registry-work-order-activation.ts:491-520); [[src/farmbench/engine/labour-compliance.ts#PPE_PROFILES]] (132-170); `ppeStatus(state).factor` feeds the injury rate (labor-system.ts:296-306). |
| Filings | [[src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS]] (20-24), requirements (51-126), `advanceLabourComplianceNight`. |
| Heat | [[src/farmbench/engine/safety-system.ts#heatInjuryFactor]] used at labor-system.ts:858-866. |
| Injury | `rollInjury` (labor-system.ts:269-330); [[src/farmbench/engine/labor.ts#workerAvailable]] (470-484); recovery (712-731). |
| Health persists | `injury`/`illness` on `WorkerState`, checked by the foundation invariant. |

## Findings

None.
