# Stage 1 — Drainage and trafficability orientation

The agent must see tile capacity, pond depth and field access before the crop is lost.

**Design intent:** `lat.md/land-water.md#Drainage` documents tile capacity, ponding and reopening; `lat.md/tool-domains.md#Schema fallbacks` requires enabling tools.

**What works (source-verified):** `buildObservation` now prefers persisted `field.drainage?.pondDepthMm` (`observe-views.ts:1789-1796`) and publishes `tileInstalled`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct` and `trafficabilityReason` (`:1855-1866`). `get_drainage_status` (`tools/registry/observability.ts:2249-2281`) returns WFPS, sediment loss, trafficability reason and an enabling tool; `soilTrafficabilityReason` (`soil.ts:462`) explains blocks.

**What is broken (source-verified, Medium):** for undrained fields the observation still falls back to a static WFPS proxy, and `get_drainage_status` at `:2263` always computes `max(0, wfps−0.85)×100` regardless of persisted depth. Settlement persists `pondDepthMm` only when drainage exists (`agronomy-field-weather.ts:332-334`), so an undrained pond is never observable from the settled value (F-1).

**Verdict:** tiled fields are well observed; undrained pond depth remains a proxy.
