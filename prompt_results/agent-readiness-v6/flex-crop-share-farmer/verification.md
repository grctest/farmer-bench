# Verification — flex and crop-share lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Overall verdict
- Technical support: **Partially functional** (orientation and pasture terms pass; terms/rent/notices/settlement have 4 medium gaps).
- Economic viability: **Not verifiable** — no fixed-seed run; tenant NAV/obligations traced in source only.

## Gate summary
| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `leasesToolEntries` `registry/leases.ts:222`, `landAuctionsToolEntries` `land-auctions.ts:117`; single spreads `registry.ts:169,198` |
| Reachable | pass | catalog parcels/landlords validated; owner binding `registry/leases.ts:234-247`; required alternatives `registry.ts:301-319` |
| Executed | pass | handlers → engine → Night callers `obligations-night.ts:128`, `lending-night.ts:128-129` |
| Effective | partial | state-derived rent/share verified; cross-year notice and scheduled-id defects |
| Observable/recoverable | pass | status/alerts; specific validation codes; caller economics reported via `ignoredArgs` |
| Settled/durable | partial | rent/share ledger postings once; shortfall no receivable (F4); NAV `contractedLeaseRentCents` `scoring.ts:597` |
| Repeatable/economical | not verifiable | renewal/settlement mechanics traced; no run |

## Symbol-location audit
All prompt-cited symbols resolved in current source. `leaseRenews` is a wrapper in `engine/leases.ts:25` (engine owner `lease-engine.ts#leaseRenewsAutomatically:600`); `cropShareSettlementCents` `leases.ts:34`; `leaseInstallments` `lease-shared.ts:22`; `createLeaseAgreement` `lease-engine.ts:158` (re-exported `finance-system.ts:64`); all other lease constants/functions at cited `lease-engine.ts`/`parcel-transfers.ts`; `leaseRentNight` `obligations-night.ts:282`; `settlementSweepsNight` `lending-night.ts:105`; `acreageReportKey` `programs.ts:714`. No stale-path findings.

## Probe limitations
No runtime/test/provider probe; seed/ruleset/opening/horizon not re-probed (365-day horizon is design context). Line numbers from 2026-11-27 reads; parallel edits may shift them.
