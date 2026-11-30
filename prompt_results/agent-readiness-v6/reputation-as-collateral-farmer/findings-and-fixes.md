# Findings and fixes — the reputation-as-collateral farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **None.** No prior v6 folder existed; no claim removed as resolved. `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorComplianceFactor` and `recordDefaultReputation` are live; `regulatorStandingView` (`engine/reputation.ts`) is published in `observe-views.ts`.

## Still open

### REP-01 — Medium — standing multipliers published but not paid out

**source-verified.** `requestConsultation` (`engine/consultation.ts:389-403`) discounts only the vet fee (`specialistId === 'vet' ? reputationServiceFeeMultiplier(...) : 1`), yet `manage_consultation status` (`tools/registry/consultation.ts:210-212`) publishes `nutritionistStanding.price/terms` and `cropConsultantStanding.price/terms`. An agent building nutritionist/agronomist standing sees a multiplier that never reduces cash; `contractorRate` (`engine/commercial-helpers.ts`) is also reputation-blind.

**Fix (exact symbol):** apply `reputationServiceFeeMultiplier` for nutritionist and agronomist bookings in `src/farmbench/engine/consultation.ts#requestConsultation`, or label the status multipliers advisory-only.

**Positive regression:** build nutritionist standing to 90, book a consult; assert fee below base and published multiplier equals applied multiplier; **Negative regression:** book with neutral standing (50); assert fee equals base and multiplier 1.

