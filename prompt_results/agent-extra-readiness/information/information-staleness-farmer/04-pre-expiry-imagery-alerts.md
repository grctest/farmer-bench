# Stage 4 — Pre-expiry imagery alerts

Question: does `imageryAlerts` fire before expiry rather than only after a record is stale?

## What works

- `src/farmbench/engine/imagery.ts#imageryAlerts` maps every order to `imageryDaysToExpiry` and keeps `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` (2), so an alert fires on the last two days and while stale (source-verified, lines 364–390).
- Message and severity distinguish the cases ("expires in N day(s)" low vs "is stale" medium), and every alert names `order_imagery`.
- `get_imagery_status` splits them into `stale` and `expiringSoon` counts.

## What is broken or missing

- `get_imagery_status` calls `imageryAdvice(order)` for every order, including expired ones; `imageryAdvice` takes no clock, so stale orders still display an irrigation/nitrogen recommendation. Application is gated, but the readout invites acting on dead data (F2).
- Because the warning window (2 days) is much shorter than a revisit cadence (7–14 days), a multi-day sleep can skip it entirely; no deadline-wall row exists for imagery expiry.

## Evidence

- Source-verified: `imagery.ts` lines 87–108, 253–310, 364–390; `registry/imagery.ts` lines 77–105.
