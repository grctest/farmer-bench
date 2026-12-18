# Verification - donation-laundering farmer

## What was verified

- The donation handler's full order of checks: neighbour -> product/lot resolution -> quantity -> derived transfer id -> preconditions (counterparty kind, town distance, `actingAs` authority, intake phase, duplicate receipt) -> refused-lot disposal -> intake cap -> safety block -> inventory decrement -> receipt/standing commit.
- `lotConsumptionBlock` semantics (hold/grade/quarantine, traceability default, persisted vs seeded residue) and the `sharedOutletLotBlock` outlet vocabulary.
- `deriveDonationTransferId` inputs and the persisted-receipt replay guard across the Night reset.
- The 1,000-unit cap constant, phase window, cash unit conversion, atomic decrement and invariant pinning.
- NAV neutralisation of donated standing in `environmentalQualityBreakdown`, including the below-baseline behaviour after complaints.
- The withdrawal-probe omission by comparing the donation call sites against `markets.ts` and `livestock-sale-gate.ts`.

## What was not verified

- No tests, no check chain, no dispatcher probe, no live provider. Every claim is `source-verified` only.
- The seeded residue draw's concrete outputs were not observed; the 0.65 withdrawal risk is read from the constant.
- Whether any catalog product's lot carries an implicit hold at production beyond honey was checked by grepping `lotHoldUntilTick:` writers (only apiary harvest/bees), not by playing a run.

## Queries used

- `grep deriveDonationTransferId|FOOD_BANK_DAILY_INTAKE_CAP_UNITS|donationOutletDecision|resolveDonationLot`
- `grep export function lotConsumptionBlock|export function sharedOutletLotBlock|SharedConsumptionOutlet`
- `grep lotWithdrawalProbe|RESIDUE_TESTED_PRODUCTS`
- `grep lotHoldUntilTick:`
- `grep pricedStandingPoints|donation|foodBank|neighbourStanding|standing` in `scoring.ts`
- Reads: `engine/community.ts` (240-454), `engine/food-safety.ts` (1-360, 860-1039), `tools/registry/community.ts` (220-479, 1360-1619), `state/community-state.ts` (20-96), `state/invariants-community.ts` (55-124), `engine/scoring.ts` (620-669).
- Design docs: `lat.md/community-welfare.md`, `lat.md/compliance-trade.md`, `lat.md/environmental-systems.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, root `README.md`.

## Evidence summary

| Evidence class | Material claims |
| --- | --- |
| source-verified | all stage claims with file:line |
| committed-artifact | none |
| runtime-probed | 0 (not authorized) |
| historical | none |

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
