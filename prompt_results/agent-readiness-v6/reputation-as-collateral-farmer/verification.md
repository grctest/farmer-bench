# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## What was verified

- Read all non-test Markdown directly under `lat.md/` that bear on reputation, community standing, compliance and elevator terms, plus root `README.md`/`CHANGELOG.md` where relevant.
- Traced the public surface from `TOOL_REGISTRY` through `get_reputation`, `sell_spot`, `manage_consultation`, `appeal_contract_default` and the credit default path.
- Confirmed `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorComplianceFactor` and `recordDefaultReputation` have live callers.
- Confirmed REP-01 at its current owner: only the vet consultation fee is discounted.
- Recorded REP-02: the appeal review is unconditionally granted.

## What was not verified

- No dispatcher or 365-day run was executed; no bun test, check chain or model provider was used.
- Economic profitability of this persona on seed 42 is **not established**.
- Exact runtime pricing at the elevator was not observed; only the source path was read.

## rg/grep queries used

- `reputation|counterpartyReputationMultipliers|buyerStandingBlock|recordDefaultReputation|regulatorComplianceFactor|recordSaleReputation|recordInputSupplierStanding|recordBuyerSale` across `src/farmbench`.
- `requestConsultation|consultation|serviceFee|standing` in `src/farmbench/tools/registry/consultation.ts`.
- `buyerStandingBlock|getBuyerStanding|recordBuyerSale` across `src/farmbench`.
- `appeal_contract_default|contract appeal|default.*appeal|appeal.*default` across `lat.md`.

## Evidence summary

- Stage 1: fully functional at source level.
- Stage 2: fully functional at source level.
- Stage 3: partially functional (REP-01).
- Stage 4: block fully functional; default durability addressed in stage 5.
- Stage 5: partially functional (REP-02).

Overall: **Partially functional**; economic result **not verifiable** without an authorized fixed-seed probe.
