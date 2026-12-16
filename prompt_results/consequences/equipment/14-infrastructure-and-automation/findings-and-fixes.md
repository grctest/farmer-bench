# Findings and fixes - infrastructure and automation

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-14-01 - Medium - Dryer controller has no dryer to recover

- File/symbol: `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS`
  includes `grain_dryer_controller`; `src/farmbench/engine/infrastructure-assets.ts#serviceDryer`
  has no caller (see 06 grain storage F-06-01).
- Caller chain: automation rule -> `applyAutomationEffect` can run a drying rule,
  but a dryer with `outOfService`/zero condition refuses and there is no tool or
  Night pass to service it.
- Before/after: the controller cannot restore the asset it controls; the
  automation investment is capped by an unrecoverable dryer.
- Fix: expose `serviceDryer` through a public tool (e.g. `manage_storage
  action=service_dryer`) and include the controller's enabling tool in the refusal.
- Regressions:
  - Negative: failed dryer -> refusal names `manage_storage service_dryer`.
  - Positive: service for 15,000c -> batch runs; a second service cannot double-charge.

### F-14-02 - Low - Two disagreeing overdue authorities for infrastructure

- File/symbol: `src/farmbench/engine/shop.ts#maintenanceDue`
  (`overdue: asset.dueDay < state.clock.day`) versus
  `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`
  (absolute `(yearIndex - origin) * 365 + day - dueDay`, last-inspection aware).
- Before/after: after day 160 of a new year, the shop row can say overdue for an
  asset inspected last year while the infrastructure status computes its real
  overdue days; or the reverse before day 160.
- Fix: have `maintenanceDue` delegate to `infrastructureOverdueDays` with the
  current clock.
- Regressions: Negative: asset inspected on day 150 last year -> both reads agree on day 10. Positive: never-inspected asset -> both overdue.

### F-14-03 - Low - Oversized automation load is invisible while the grid is up

- File/symbol: `src/farmbench/engine/power-system.ts#powerAvailable`.
- Before/after: `gridUp` returns true regardless of `installedAutomationLoadKw`; only an outage compares generator kW against load. An agent sees the shortfall only when the outage starts.
- Fix: publish a pre-outage readiness warning when installed load exceeds generator kW.
- Regressions: Negative: outage with 30 kW load and 20 kW generator -> automation pauses. Positive: 10 kW generator for 5 kW load -> backup works.
