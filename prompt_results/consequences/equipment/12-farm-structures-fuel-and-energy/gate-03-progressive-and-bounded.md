# Gate 03 — Progressive and bounded

Decay, write-down, spoilage, reserve draw, outage and debt worsen under explicit clamps
with integer-cent settlement, except contamination which has no accumulation path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated storm/flood nights compound; delivery quotes tier by litres | `src/farmbench/engine/events.ts#applyStructureWeatherDamage`, `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate` |
| Registration/availability predicate | Outage days rejected outside 1..MAX; per-event double-charge stamps | `src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS`, `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState` (`lastStormDamageEventId`, `lastFloodDamageEventId`) |
| Handler | One event cannot recharge the same asset twice | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` |
| Engine mutation | Storm loss capped at 40 pct/event; flood at 15 pct; outage capped at 30 days | `src/farmbench/engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` (module-private), `src/farmbench/engine/infrastructure-assets.ts#MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (module-private), `src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS` |
| Scheduler/Night caller | Nightly outage decrement; greenhouse energy posting per night | `src/farmbench/engine/power-system.ts#advancePowerNight`, `src/farmbench/engine/greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` |
| Persisted state | Reserve floor 5 L; yard tank 2,000 L; diesel base 120c/L + 15c/L fee; bulk tiers 5%/2% | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` |
| Observation/alert | Gelling-risk and reserve-low notices fire before failure | `src/farmbench/engine/machinery-system.ts#FUEL_GELLING_RISK`, `src/farmbench/engine/observe-alerts.ts#FUEL_RESERVE_LOW` |
| Recovery action | Construct gain fixed at +10 pct; sandbagging fixed 25,000c; incident actions fixed cents | `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT`, `src/farmbench/engine/infrastructure-assets.ts#SANDBAGGING_COST_CENTS`, `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` |
| Buyer/disposal gate | Spoilage factor multiplies stored value; resale scales from full-condition basis (no NAV compounding on repair) | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Integer-cent postings; invariants cap outage and stamps | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (outage cap via `src/farmbench/engine/state/invariants-extra.ts`) |
| Contamination accumulation | MISSING — no fuel-quality stamp exists, so nothing can worsen or be bounded | MISSING |

Verdict: Partially functional
Evidence class: source-verified (clamp constants: committed-artifact, module-private but enforced in-module)
