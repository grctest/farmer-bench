# Verification - custom-hire operator

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols: `publishedCustomJobOffers`, `quoteCustomJob`, `acceptCustomJob`, `customJobOwnerHours` (`custom-job-market.ts`); `phaseAncillaryCapCents`, `cappedAncillaryIncomeCents`, `ancillaryDominanceGuard`, `customWorkMarginCents`, `customWorkLateLiabilityCents` (`ancillary-income.ts`); `contractorWeekQuote`, `bookContractor`, `cancellationPenaltyFromCostCents` (`contractor-capacity.ts`).
- Traced `acceptCustomJob` handler -> engine mutation -> ledger/standing/field effect (see `F26-03`).
- Confirmed `settleDueContractorBookings` has a Night caller in `src/farmbench/engine/labor-system.ts:550`.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- All statements are source-verified; no runtime success claimed.

## Reproduce

```sh
grep -rn "acceptCustomJob\|customJobFieldEffect" src/farmbench/engine/custom-job-market.ts
grep -rn "settleDueContractorBookings" src/farmbench --include='*.ts'
```
