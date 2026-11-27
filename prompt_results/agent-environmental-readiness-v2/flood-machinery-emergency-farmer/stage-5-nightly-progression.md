# Stage 5 — Nightly progression

**Question:** do unmitigated incidents worsen and damage assets (`advanceIncidentsNight`)?

## What works

- `advanceIncidentsNight` is wired into the shared night domain pass and runs on both owner-only and crewed farms (`src/farmbench/engine/labor-system.ts` night pass; see `lat.md/machinery-labor.md# Labor`). It computes elapsed days against `deadlineDays`, scales the loss by containment, posts a balanced `losses`/`cash` ledger entry, and marks the incident `escalated` with `lossPosted`/`lastLossDay` (`emergency-response.ts:411-467`).
- The flood-specific nightly loop also applies physical exposure: at night, while a flood event is active and a flood incident is still `open`, `events.ts:540-559` calls `applyFloodAssetExposure` with the event severity (`infrastructure-assets.ts:461-509`). Protected assets are skipped (`:475,491`).
- Late response is allowed on `escalated` with a 1.5× action cost (`emergency-response.ts:328-335`), so there is a recovery path after the deadline.

## What is broken / missing for an agent

- The cash loss is **one-shot**: `advanceIncidentsNight` posts once then flips to `escalated` (`:425-455`), and `respondToIncident` rejects only `contained`/terminal states, so an escalated incident never accrues further `lossPerDayCents`. The name implies per-day loss but `deadlineDays: 2` produces a single $22k × containment debit regardless of flood length (F-48-05).
- Physical exposure uses `eventSeverityMagnitude` (a fixed 0.4/0.7/1 mapping, `events.ts:88-97`) rather than the calibrated flood magnitude, so a "major flood" and an ordinary flood damage the same share when both have the same catalog severity.

## How to fix

Charge the containment-scaled loss on every overdue night while the incident is `open`/`escalated`, expose `daysOverdue`/`nextLossCents` in `incidentAlerts`, and scale `applyFloodAssetExposure` with `eventMagnitude('flood', severity)` so the calibrated band reaches the nightly debit.

**Docs:** `lat.md/events-markets.md#Event magnitude and breadth`, `lat.md/machinery-labor.md# Labor`, `lat.md/finance-night.md#Transfers and compliance`.
