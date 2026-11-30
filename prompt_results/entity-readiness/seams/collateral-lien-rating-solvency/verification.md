# Verification — collateral → lien → rating → solvency

## Frame

Seed **7**, ruleset `standard`, opening with a real asset, operating line and consent path, horizon 365 days. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings and symbol citations |
| committed-artifact | `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, README, CHANGELOG |
| runtime-probed | None |
| historical | Prior reports — used only to frame probe candidates |

## Source symbols read

`lender.ts#lienSaleGuard`, `credit.ts` (`applyCreditRatingEvent`, `applyOverdraftDistress`, `pledgedCollateralValueCents`, `pledgedCollateralHeadroomCents`, `recordLoanDefaultConsequences`), `tools/registry/finance-credit.ts` (`pledge_collateral`, `release_lien`, aliases), `engine/finance/lending-night.ts:163-179`, `engine/scoring.ts#computeNav`, and the 15+ sale-outlet `lienSaleGuard` call sites.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Pledge authority | asset-derived, caller ignored | **resolved** |
| Sale gate | guard wired across outlets + aliases | **resolved** |
| Rating event | persisted single authority | **resolved** |
| Borrowing base | stale funds after release | **open CLN-02/CLN-03** |
| Solvency | distress fee repeats nightly | **open CLN-01** |

No source, test, config, `lat.md`, prompt, golden or reference artifact was modified.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/credit.ts#lenderStandingTermFactor/#emergencyMicroDistressReason`, `engine/lender.ts#lienSaleGuard/#hasWarehouseReceipt`, `engine/reputation.ts#regulatorStandingView`, `engine/scoring.ts#computeNav`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 2 resolved finding group(s), 1 still open (CLN-01).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
