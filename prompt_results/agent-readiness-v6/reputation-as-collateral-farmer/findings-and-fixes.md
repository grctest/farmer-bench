# Findings and fixes — Reputation-as-collateral farmer

Re-derived from current source at commit `b170effb` (2026-11-28). No earlier v6 folder existed for this persona; there are no prior finding IDs to re-status. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| REP-01 | Medium | 3 | `requestConsultation` discounts only the vet fee: `specialistId === 'vet' ? reputationServiceFeeMultiplier(...) : 1` (consultation.ts:391-396). Yet `manage_consultation status` publishes `nutritionistStanding.price/terms` and `cropConsultantStanding.price/terms` (registry/consultation.ts:210-212), so an agent building nutritionist/agronomist standing sees a multiplier that never reduces cash. `contractorRate` (commercial-helpers.ts:16-29) is also reputation-blind; reputation only adjusts contractor *capacity* (contractor-capacity.ts:483). | src/farmbench/engine/consultation.ts#requestConsultation:389-403; src/farmbench/tools/registry/consultation.ts:210-212; src/farmbench/engine/commercial-helpers.ts#contractorRate:16 | source-verified | Apply `reputationServiceFeeMultiplier(getReputationScore(state, specialistId))` for nutritionist and agronomist bookings (and fold contractor reputation into `contractorRate`), or change the status readouts to label those multipliers advisory-only rather than payable terms. | Build nutritionist standing to 90, book a consult; assert fee `< SPECIALISTS.nutritionist.costCents` and that the published multiplier equals the applied multiplier. | Book with neutral standing (50); assert fee exactly equals the published base fee and multiplier 1, with no hidden discount. |

## Re-statused claims

- No prior v6 deliverables existed for this persona; no claim removed as resolved. `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorComplianceFactor` and `recordDefaultReputation` all still reproduce as live.

## Now-fixed items

- None established in this run.
