# Gate 3 — Progressive and bounded

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Repeated storms, ongoing wear, sustained outage, low tank condition |
| Handler | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1233`), `applyFloodAssetExposure` (`:1641`), `tankLeakLossLitres` (`fuel-pricing.ts:192`), `advancePowerNight` (`power-system.ts:342`) |
| Engine mutation | condition clamped `>= 0` (`:1274`); storm damage `<= 40`; flood `<= 15` (+10 runoff); leak `(40-condition)*2`; outage `<= 30` days |
| Scheduler / Night caller | Night wear and power ticks |
| Persisted state | condition, fuel quantity, outage days |
| Observation | damage/leak notices |
| Recovery action | repair/sandbag/refuel |
| Buyer / disposal gate | n/a |
| Ledger / NAV | integer cents; `tankLeakContainmentCostCents` requires a safe integer |
| Exact source symbol | `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` |
| Evidence class | source-verified |

Decay, write-down, spoilage, reserve draw and outage all worsen under explicit clamps and integer settlement.
