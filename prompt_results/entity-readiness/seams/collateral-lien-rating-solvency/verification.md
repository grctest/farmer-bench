# Verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** repository source (`realism_v1` where configurable)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** - no dispatcher probe, no test run, no model provider.

## Design documents read

All 57 non-test Markdown files directly under `lat.md/`, plus root `README.md`
and `CHANGELOG.md`, with focus on `finance.md#Credit and debt`,
`finance.md#Lender covenants and collateral`,
`enterprise-economics.md#Upkeep, insurance, and lending` and `scoring.md`.

## What was verified (source-verified)

- Pledge authority `resolveCollateralValueCents` (`lender.ts:710-746`),
  `pledge_collateral` (`finance-credit.ts:778-884`),
  `pledgedCollateralValueCents`/headroom (`credit.ts:835-884`).
- Sale guard `lienSaleGuard` (`lender.ts:846-873`) and all registry callers
  (`grep -rn lienSaleGuard src/farmbench/tools`): diversification, leases,
  machinery-auction, machinery, manure, markets-specialty, markets-tool-sell-spot,
  markets, structures, plus engine callers market-system, marketing-contracts,
  perennial-blocks, transaction-friction.
- Absence of the guard in `community.ts` (`deliver_to_coop`, `donate`) and in
  `sharedOutletLotBlock` (`food-safety.ts:955-977`).
- Rating authority `applyRatingEvent`/`applyCreditRatingEvent`
  (`credit.ts:478-532`) and `creditProductAvailable` (`:652-680`).
- Operating-line draw `borrowOperatingLine` (`finance.ts:273-311`) and handler
  (`tools/registry/finance.ts:363-470`).
- Standing band `lenderStandingBand` (`lender.ts:1264-1276`) and
  `LENDER_BAND_TERMS` (`:361-371`), limit sizing (`:379-404`).
- Distress `applyOverdraftDistress` (`credit.ts:579-649`) and its Night caller
  (`lending-night.ts:155-172`), NAV basis (`scoring.ts:1063-1068`).
- Pending-pledge disbursement (`finance.ts:820-880`).

## What could not be verified

- Any runtime behaviour: whether a seeded 365-day run reaches a pledged-lot
  disposal, whether a downgrade ever binds a draw, or the economic value of
  either bypass. Source-derived reads establish the missing calls; they cannot
  prove a dispatcher path succeeds.
- Exhaustive enumeration of every asset-disposal outlet in the game; the
  registry callers above were enumerated by grep, and community.ts was
  inspected.
- Whether the persisted line limit is ever recomputed after a rating event at
  runtime (no probe).

## CLN-01 re-check (historical caveat)

`applyOverdraftDistress` is once per year (`distress_fee:<yearIndex>` marker,
`credit.ts:595-631`), and the disposal-compounding fine is once per death
movement (`livestock-husbandry.ts:1674-1790`). No overnight compounding of the
distress fee is present in current source; not reproduced.

## Commands / queries used

```text
lienSaleGuard|pledgedSaleAllowed|isCollateralPledged|hasLienRelease|hasLienPayoff
pledgedCollateralValueCents|pledgedCollateralHeadroomCents|COLLATERAL_ADVANCE_PCT
applyCreditRatingEvent|applyRatingEvent|creditProductAvailable|creditRatingFromApplications
borrowOperatingLine|borrow_operating_line|lenderLineLimitCents|operatingLineLimit
lenderStandingBand|LENDER_BAND_TERMS
applyOverdraftDistress|negativeCashDays|distress_fee
deliver_to_coop|donate|sharedOutletLotBlock|neighbourSaleBlock
settleDueCreditDisbursements|pendingPledgeFor
```

No `bun test`, no check chain, no dispatcher or model-provider run, no `lat check`.

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and all four findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | CLN-01 and the "lienSaleGuard across all outlets" note were re-checked |

## lat.md

No `lat.md/` change was made; this audit only writes reports inside its target
folder.
