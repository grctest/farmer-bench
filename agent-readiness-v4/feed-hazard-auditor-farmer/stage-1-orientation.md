# Stage 1 — Orientation (v4)

**Intended behavior (lat.md).** The agent should see hazard flags on rations and stored feed before feeding (`lat.md/nutrient-herd-detail#Body condition and hazards`, `lat.md/tool-domains.md`).

**Works now (partial improvement over v3).** `buildObservation`'s context now includes a per-lot storage projection with `moisturePct`, `mycotoxinRiskIndex`, `wetHoldingHours` and grade (`src/farmbench/engine/observe-views.ts:290-370`; types at `src/farmbench/engine/observe.ts:305,539-543`). `get_herd_status` publishes `reserves.feedDaysRemaining`/`feedQuality` and `care.reasons`.

**Broken / missing (FH-1).** `get_inventory` still returns the raw lot page via `optionalPage` (`src/farmbench/tools/registry/observe.ts:342-365`) with no computed hazard flag, `HerdObservation` still carries only id/species/head/feedReserve/health/water/productUnits, and `observe-alerts.ts` has no hazard alert. An agent relying on the default view still cannot see danger before feeding.

**Exact fixes.** Add the assay fields to the `get_inventory` projection and `HerdObservation`, and publish a distinct pre-feed hazard alert with an enabling tool.
