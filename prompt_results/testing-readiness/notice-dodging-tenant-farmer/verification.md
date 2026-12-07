# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No bun test, check chain, model provider or lat CLI was run. Evidence is source + committed artifacts only.

## What was verified

- `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` are exported from `lease-shared.ts` and re-exported by `leases.ts`; the constants are 185 and the recurrence helper.
- `renewLeasesOnNoticeDay` is wired into Night (`lending-night.ts:46`) and consumes/clears notice entries per term.
- `settleDueCropShare` is wired into Night (`lending-night.ts:143`) and derives the landlord split from `sold.grossRevenueCents`.
- `settle_crop_share` echoes caller price/gross/share/input-cost fields as `ignoredArgs`.
- `request_rent_renegotiation`/`decide_rent_renegotiation` are owner-gated by `hasLeaseBindingAuthority` and bounded by `renegotiateLeaseRent` (floor 90%, cap 110% of fair).
- `landlordReputationKey` resolves the named lessor `landlord-hansen` at opening.
- `contractedLeaseRentCents` excludes flex/crop_share, and `outstandingObligationsCents` does not read scheduled crop-share items.
- Lease observation alerts use the current year index rather than persisted `noticeYearIndex`/`renewalYearIndex`.

## What was not verified

- No dispatcher run, so tool success paths are inferred from handler code, not executed.
- No seeded run to measure the economic magnitude of F-M2.
- No invariant sweep executed; validation rules were read, not run.

## Queries used (rg/grep equivalents)

- `renegotiateLeaseRent|renegotiate_lease|settleDueCropShare|leaseNoticeRequiredDay|missedNoticeRecurrenceDay|cropShareSettlementCents|lease_notice` under `src/farmbench`.
- `scheduled|obligation|payable|accounts_payable|liabilit|lease` in `src/farmbench/engine/scoring.ts`.
- `leaseRent` and `collectRawSums` under `src/farmbench/engine`.
- `renegotiation.*expire|RENEG|rentRenegotiationDeadline|renegotiations` under `src/farmbench`.
- `function hasLeaseBindingAuthority` under `src/farmbench`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Notice day is 185 and recurrence helper exists | source-verified | `src/farmbench/engine/lease-shared.ts:14`, `:20-30` |
| Renewal consumes notice entries | source-verified | `src/farmbench/engine/lease-engine.ts:1433-1451` |
| Crop-share split uses executed gross | source-verified | `src/farmbench/engine/lease-engine.ts:1339-1344` |
| Caller price args ignored | source-verified | `src/farmbench/tools/registry/leases.ts:1511-1523` |
| Renegotiation owner-gated and bounded | source-verified | `src/farmbench/tools/registry/land-auctions.ts:610-623`; `src/farmbench/engine/lease-engine.ts:996-1049` |
| Alerts use current year index | source-verified | `src/farmbench/engine/observe-alerts.ts:681-699` |
| Crop-share excluded from NAV payables | source-verified | `src/farmbench/engine/scoring.ts:1240-1305` |
