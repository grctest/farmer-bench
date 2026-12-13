# Verification

## Fixed setup

- Seed 42 (prompt suggests `--seed 1`; source audit, seed does not affect the cited code paths), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No test suite, check chain, dispatcher probe, model provider or lat CLI was run. Evidence is source + committed artifacts only.

## What was verified

- `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` are exported from `lease-shared.ts` and re-exported by `engine/leases.ts`; the deadline is day 185 and `missedNoticeRecurrenceDay(365)` returns 185 (`src/farmbench/engine/lease-shared.ts:14-30`).
- `renewLeasesOnNoticeDay` is wired into Night after `settleDueCropShare` (`src/farmbench/engine/finance/lending-night.ts:133-134`), consumes/clears year-stamped notice entries, and persists `noticeYearIndex`/`renewalYearIndex` (`src/farmbench/engine/lease-engine.ts:1607-1715`).
- `settleDueCropShare` derives the landlord split from `sold.grossRevenueCents` (`src/farmbench/engine/lease-engine.ts:1329-1391`).
- `settle_crop_share` echoes caller price/gross/share/input-cost fields as `ignoredArgs` and persists the share (`src/farmbench/tools/registry/leases.ts:1672-1684`, `:1887`).
- `request_rent_renegotiation`/`decide_rent_renegotiation` are owner-gated by `hasLeaseBindingAuthority` (`src/farmbench/tools/registry-types.ts:23`) and bounded by `renegotiateLeaseRent` (90% floor, 110% cap; `src/farmbench/engine/lease-engine.ts:999-1072`).
- `landlordReputationKey` resolves the named lessor and NAV prices landlord standing (`src/farmbench/engine/reputation.ts:173-189`; `src/farmbench/engine/scoring.ts:689-694`).
- `contractedLeaseRentCents` excludes flex/crop-share and `outstandingObligationsCents` does not read scheduled crop-share items (`src/farmbench/engine/scoring.ts:1541-1606`).
- Lease observation alerts use the current year index rather than the persisted indices (`src/farmbench/engine/observe-alerts.ts:704-722`).
- `leaseNoticeStatus` now reads `noticeYearIndex`/`renewalDay`/`renewalYearIndex`/`noticeFiledYearIndex` but has no current-day input (`src/farmbench/tools/registry/leases.ts:227-264`).

## What was not verified

- No dispatcher run, so tool success paths are inferred from handler code, not executed.
- No seeded run to measure the economic magnitude of F-M2.
- No invariant sweep executed; validation rules were read, not run.

## Queries used (rg/grep equivalents)

- `renegotiateLeaseRent|renegotiate_lease|settleDueCropShare|leaseNoticeRequiredDay|missedNoticeRecurrenceDay|cropShareSettlementCents|lease_notice` under `src/farmbench`.
- `noticeYearIndex|renewalYearIndex|noticeFiledDay` under `src/farmbench`.
- `scheduled|obligation|payable|leaseRentLiability` in `src/farmbench/engine/scoring.ts`.
- `cropshare_|sharePct|CROP_SHARE_FIFTY_FIFTY_PCT` under `src/farmbench`.
- `landlordReputationKey|adjustReputation` under `src/farmbench`.
- `hasLeaseBindingAuthority` under `src/farmbench`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Notice day is 185; recurrence helper rolls by term | source-verified | `src/farmbench/engine/lease-shared.ts:14-30` |
| Renewal consumes notice entries and persists year indices | source-verified | `src/farmbench/engine/lease-engine.ts:1607-1666` |
| Crop-share split uses executed gross | source-verified | `src/farmbench/engine/lease-engine.ts:1329-1391` |
| Caller price/gross args ignored | source-verified | `src/farmbench/tools/registry/leases.ts:1672-1684` |
| Renegotiation owner-gated and bounded | source-verified | `src/farmbench/tools/registry/land-auctions.ts:691-743`; `src/farmbench/engine/lease-engine.ts:999-1072` |
| Alerts use current year index | source-verified | `src/farmbench/engine/observe-alerts.ts:704-722` |
| Crop-share/flex excluded from NAV payables | source-verified | `src/farmbench/engine/scoring.ts:1541-1606` |
| `noticeMissed` has no current-day input | source-verified | `src/farmbench/tools/registry/leases.ts:258-262` |
| Persisted share is never read | source-verified | `src/farmbench/tools/registry/leases.ts:1887`; `src/farmbench/engine/lease-engine.ts:1287`, `:1532` |

Evidence classes: source-verified for all findings; runtime-probed none; committed-artifact none new; historical none.
