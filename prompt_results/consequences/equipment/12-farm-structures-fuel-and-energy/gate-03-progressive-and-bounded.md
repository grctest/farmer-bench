# Gate 03 — Progressive and bounded

Decay, spoilage, reserve draw, outage and debt worsen under explicit clamps with integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Storm clamp | 40 pct module-private clamp | src/farmbench/engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT |
| Flood clamp | 15 pct module-private clamp | src/farmbench/engine/infrastructure-assets.ts#MAX_FLOOD_EXPOSURE_DAMAGE_PCT |
| Construct gain | Bounded condition gain pct | src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT |
| Leak curve | 0 L at >=40 condition, linear below | src/farmbench/engine/fuel-pricing.ts#tankLeakLossLitres |
| Outage cap | Max outage days bound | src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS |
| Integer money | All cents integer-settled | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Integer litres | Whole reserve litres only | src/farmbench/engine/machinery.ts#applyFuelTankLeakReserve |
| Reserve floor | 5 L floor gates work | src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L |
| Failed threshold | 20 pct failed line | src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT |
| Resale curve | Condition-priced resale | src/farmbench/engine/machinery.ts#resaleValueAtCondition |

Verdict: Pass — degradation is clamped and integer-settled.

Evidence class: source-verified
