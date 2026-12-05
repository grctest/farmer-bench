# Stage 1 — Orientation (80)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `get_lease_status` phase `*` (`leases.ts:1676-1725`); `get_land_auctions`/`bid_on_land_auction` (`land-auctions.ts:121,234`); `get_upcoming_obligations` hand schema horizon 1–365 (`finance.ts:940-1001`); `get_observation` (`observe.ts:314`) |
| Registration | `leasesToolEntries` (`registry.ts:175`), `landAuctionsToolEntries` (`:204`); one each, unique-name throw at construction (`registry.ts:641-650`) |
| Handler | status maps agreements + notice scan + `upcomingRent` (`leases.ts:1696-1722`); obligations via `upcomingObligationItems` (`obligations-night.ts:61-204+`: fixed/grazing installments listed, flex/crop_share skipped `:190`, scheduled payable kinds incl. crop-share `:110-120`) |
| Mutation | none (reads). Notice status derived from application strings (`leaseNoticeStatus`, `leases.ts:189-210`) |
| Night caller | n/a |
| State | `leases.agreements`, `programsState.applications/funds`, `landAuctions.lots/renegotiations`, parcels |
| Observation | structures, installments, notice/renewal days, next rent, auction windows visible. Friction: `upcomingRent` lists flex/crop-share amounts with `unpaid:false` (`leases.ts:1700-1708`) — amount reads as due when it is not a cash installment |
| Ledger/NAV | none on read; `contractedLeaseRentCents` excludes flex/crop_share from NAV lease liability (`scoring.ts:1245-1254`) and from obligations total consistently |
| File:symbol | `tools/registry/leases.ts#get_lease_status` handler; `engine/finance/obligations-night.ts#upcomingObligationItems` |
| Verdict | Pass with friction (Low: flex/share amounts in `upcomingRent`). Deadlines visible **before** day 185 via `noticeDay`/`noticeMissed` — but `noticeMissed` reads the stale-entry bug (stage 4). |
