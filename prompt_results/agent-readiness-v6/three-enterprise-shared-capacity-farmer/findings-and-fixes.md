# Findings and fixes — the three-enterprise shared-capacity farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Resolved:** scheduler arbitration/pause/resume and capacity derivation are wired; `capacityResourcesForState` (`engine/scheduler/capacity.ts`) is state-derived; shared ancillary caps live; the land-enterprise NAV double count is removed (**committed-artifact**).

## Still open

### F105-01 — Medium — shared-asset cost not allocated per enterprise

**source-verified.** Generator fuel burns from one `power` seam (`engine/power-system.ts#generatorBurnForNight`) and ancillary income uses one shared cap (`engine/ancillary-income.ts#ancillaryIncomeCents`); a source-wide check finds no `enterpriseId` key on either. The three-way contention cannot attribute one shared-asset cost per enterprise.

**Fix (exact symbol):** add an `enterpriseId`/work-order key to the shared-asset use record and an allocation helper in `src/farmbench/engine/power-system.ts` consumed by the ledger and `computeNav`.

**Positive regression:** three enterprises each use the shared cooler/generator in one tick; assert three attributed debits summing to one physical draw; **Negative regression:** two enterprises claim the same use; assert one physical draw and a duplicate-attribution rejection.

