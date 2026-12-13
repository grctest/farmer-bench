# Stage 3 - Service fees

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard
diversified farm", horizon 365 days. Runtime not re-probed.

## Trace

| Link | Symbol | Evidence |
|---|---|---|
| Fee multiplier | [[src/farmbench/engine/reputation.ts#reputationServiceFeeMultiplier]] (`reputation.ts:127-129`) | source-verified |
| Consultation booking | [[src/farmbench/engine/consultation.ts#requestConsultation]] (`consultation.ts:400-411`) | source-verified |
| Vet standing readout | `vetConsultStanding` (`consultation.ts:1532-1538`) | source-verified |
| Nutritionist readout | `nutritionistConsultStanding` (`consultation.ts:1541-1552`) | source-verified |
| Agronomist readout | `cropConsultantStanding` (`consultation.ts:1555-1567`) | source-verified |

## Assessment

- Executed: the booking charges `specialist.costCents * feeMultiplier`.
- Effective: **only for the vet**. `feeMultiplier` is
  `specialistId === 'vet' ? reputationServiceFeeMultiplier(...) : 1`
  (`consultation.ts:402-407`). The nutritionist and agronomist multipliers are
  computed and published by their readout helpers but are not applied to the
  fee, so their standing never reduces cash. This is REP-01, confirmed open.
- Contractor fees: no standing multiplier was found on the contractor hire
  fee path in this pass.
- Finding: REP-M1 (Medium).
