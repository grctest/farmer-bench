# Verification - food bank

## Fixed setup
Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Verified from source
- `neighbour-foodbank` identity (kind `food_bank`, 3.1 km south, standing 50), uniqueness and
  classification.
- `donate` preconditions (kind, town distance, authority, phase, replay), intake cap, safety gates.
- No cash/receivable on product donation; cash donation is a distinct charity expense.
- NAV neutralization of donated standing and the persisted receipt invariant.
- Night reset preserves receipt/standing history.
- `trade_with_neighbour` does not accept the food bank.

## Could not verify
- A dispatcher path succeeding at runtime, or any 365-day economics.
- Whether `trade_with_neighbour` for food banks was ever intended (no design doc states it).

## Queries used
`rg "FOOD_BANK_INTAKE_PHASES|FOOD_BANK_DAILY_INTAKE_CAP_UNITS|donationStandingPoints|DonationRecord|FoodBankIntakeState|donations"`,
`rg "donationOutletDecision|deriveDonationTransferId|FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT|foodBank"`,
`rg "resetFoodBankIntake"`, `rg "assertFoodBankIntake|assertCoopState"`.

## Evidence classes
source-verified: all stage claims and findings. committed-artifact: none. runtime-probed: none.
historical: none relied upon.

## Enhancement pass

- **Re-verified (source-verified):**
  - Identity: `neighbour-foodbank` is kind `food_bank`, 3.1 km south, standing 50
    (`catalog/data/community/neighbours.json:61-71`).
  - FB-L1: `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`engine/community.ts:99-102`); the
    trade handler rejects any other kind (`tools/registry/community.ts:873-884`); the donation
    allow-list accepts `food_bank`/`town` (`engine/community.ts:94-97`,
    `tools/registry/community.ts:268-278`).
  - Donation gate: authority, intake phase, replay via `transferId` (`tools/registry/community.ts:262-326`);
    cap pre-check (`:1408-1422`, `:1509-1526`); safety gate (`:1423-1437`); product branch posts no
    ledger entry and returns no `ignoredArgs` (`:1454-1480`); cash branch debits `cash`/credits
    `charity` (`:1527-1544`).
  - NAV neutralization: `pricedStandingPoints` subtracts donated points above the default standing
    (`engine/community.ts:464-473`), and `communityStandingView` publishes `pricedStanding` and the
    intake window (`:475-567`).
- **Corrected:** FB-L2 - the mechanism sentence. `donationOutletDecision` computes `ignoredArgs`
  only from an `overrides` argument (`engine/community.ts:282-304`), and the `donate` handler never
  passes caller input as overrides (it uses `resolveDonationLot` at `tools/registry/community.ts:1379`
  and `donationPreconditions` at `:1401`). The agent-visible defect (silently ignored grade/price
  args, no echo) is real; severity stays Low.
- **Invalidated:** none.
- **Could not re-verify:** runtime dispatcher success, the food bank's economic viability, and
  whether `trade_with_neighbour` for food banks was ever intended.
- **Queries used:** grep for `TRADE_COUNTERPARTY_KINDS`, `donationOutletDecision`,
  `TOWN_DONATION_MAX_DISTANCE_KM`, `adjustNeighbourStanding`, `FOOD_BANK`,
  `pricedStandingPoints`; direct reads of `engine/community.ts`, `tools/registry/community.ts`,
  `catalog/data/community/neighbours.json`, `catalog/community.ts`.
- **Evidence-class summary:** source-verified for all re-checks; committed-artifact none;
  runtime-probed none; historical none relied upon.
