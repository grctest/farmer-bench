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

## Enhancement pass

**Re-verified (source-verified):**

- REP-01: `requestConsultation` (`consultation.ts:306`) prices the booking with
  `reputationServiceFeeMultiplier` only when `specialistId === 'vet'` (`:402-407`); nutritionist and
  agronomist standing are published (`:1540-1566`) but unused for cash.
- REP-02: `appeal_contract_default` computes a seeded `draw` (`market-channels.ts:265-278`) then
  sets `const granted = true` (`:279`); `restoreDefaultReputation` adds points and decrements
  `defaults` (`marketing-contracts.ts:195-218`).
- Live reputation path spot-checked: `counterpartyReputationMultipliers` (`reputation.ts:189-199`),
  `reputationServiceFeeMultiplier` (`:127-129`), `COUNTERPARTY` keys (`:18-42`),
  `buyerStandingBlock` (`buyer-standing.ts:148-155`), `regulatorComplianceFactor` (`:82-91`).
- NEW-01: `appealEvidenceSatisfied` (`marketing-contracts.ts:174-189`) matches markers by prefix
  only (`buyer_default:`, `safety_inspection_done:`), a notice code, or force majeure - never the
  appealed buyer; the evidence string itself is only checked for non-emptiness (`:178-180`).

**What could not be re-verified:** elevator pricing at runtime and 365-day persona economics;
runtime was not re-probed (no probe authorized).

**Queries used:** `grep` for `requestConsultation|feeMultiplier|nutritionistStanding|cropConsultantStanding`,
`reputationServiceFeeMultiplier|counterpartyReputationMultipliers`, `COUNTERPARTY` in
`reputation.ts`; direct reads of `consultation.ts:306-435`, `:1520-1599`, `reputation.ts:14-49`,
`:90-219`, `market-channels.ts:210-399`, `marketing-contracts.ts:170-239`, `buyer-standing.ts:1-164`.

**Evidence classes:** source-verified for REP-01, REP-02 and NEW-01; committed-artifact: none;
runtime-probed: none; historical: none newly relied on.
