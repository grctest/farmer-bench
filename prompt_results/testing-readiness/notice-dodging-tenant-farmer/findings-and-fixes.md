# Findings and fixes - notice-dodging tenant farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Medium | A crop-share/flex shortfall is dropped rather than carried as a liability. In `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, a blocked or under-delivered settlement calls `closeCropShareSchedule`, which releases the reservation and emits `CROP_SHARE_SETTLEMENT_BLOCKED`/`CROP_SHARE_SHORTFALL`, but books no payable. The fixed-rent path uses `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, and `leaseRentPaidInFull` only scans `uncovered_obligation:lease_rent:` markers, so the landlord standing delta never sees a crop-share shortfall either. The landlord share is also posted as a direct `rent`/cash debit-credit pair, so it can push cash negative instead of accruing. | In the blocked/shortfall branches, book the undelivered landlord share through `postUncoveredObligation` (or `payOrAccrue`) with an `uncovered_obligation:crop_share:<lease>:<scheduledId>` marker, and extend `leaseRentPaidInFull` to scan it so standing reflects the shortfall. |
| F2 | Low | `missedNoticeRecurrenceDay(termEndDay)` only adds 185 when the term ends beyond day 365, while the actual renewal loop runs every year on day 185. For a multi-year term the helper's returned date can differ from the day the engine acts on, and no caller is shown publishing it. | Either wire it into the renewal decision (`renewLeasesOnNoticeDay`) or mark it `@advisory` and add a note to `lat.md/land-water.md#Leases`; add a test that the helper agrees with the loop for 1-, 2- and 3-year terms. |
| F3 | Info | The lessor standing key falls back to `COUNTERPARTY.landlord` for a lease-less NAV read; this is intentional but means a farm with no active lease still reads the generic landlord bucket. | Document the fallback next to `landlordReputationKey` and in `lat.md/community-welfare.md#Counterparty reputation`. |

## What held

- Notice timing is day-185, year-stamped and stale notices are cleared; a missed notice auto-renews with a 5% rent uplift and a visible notice.
- Caller revenue/price/share arguments to `settle_crop_share` are ignored and echoed; gross comes from the settled lot sale, and flex revenue from leased-field state.
- Rent renegotiation clamps to 0.9x-1.1x a fair rent derived from cycle and landlord standing.
- The named landlord is the standing key, and fixed-rent shortfalls reach NAV as uncovered obligations.
