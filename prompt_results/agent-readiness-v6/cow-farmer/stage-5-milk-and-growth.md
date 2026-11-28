# Stage 5 — Milk and growth — cow farmer

**Verdict: Partially functional. Evidence: source-verified.**

Milking/cooling and beef growth must persist quality through settlement rather than caller labels; discovery of dairy reads is now explicit.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock collect/set_milking/dry_off/growth_curve/age_class`, `manage_markets weight` | livestock + markets groups | source-verified |
| Dairy read | `manage_dairy action=get_dairy_status/cool_tank/service_cooler` | actions in `tools/registry/animal-care.ts:1676,1756,1787,1829`; explicitly named by `get_profit_levers` (`livestock/livestock.ts:69,73,118`) | source-verified (COW-02 resolved) |
| Lactation | `engine/dairy-operations.ts#dailyMilkKg`, `engine/calibrated-livestock.ts#woodLactationYieldLbPerDay` | calibrated Wood curve with live callers | source-verified |
| Tank | `#dairyTankTick`, `engine/livestock-tick.ts:1179` | cold-chain warming, cooler capacity, graded dump share | source-verified |
| Dry-off | `#shouldDryOff`, `livestock-tick.ts:855` | 305-day rule live | source-verified |
| Components / SCC | `#milkComponentPricing`, `CALIBRATED_DAIRY` | quality derived from persisted herd/machine state, not caller label | source-verified |
| Parlor gate | milking_parlor machine or serviced robotic milker | enforced in `collect`; alert names `manage_dairy action:cool_tank` (`observe-alerts.ts:1259`) | source-verified |

## Trace

- **Exposed / reachable:** `get_dairy_status`/`cool_tank`/`service_cooler` are now discoverable through profit levers; they remain actions, not standalone tools (residual, downgraded to resolved).
- **Executed / effective:** tank temperature, cooler capacity and components persist into sale settlement; caller `tankTempC` ignored (`registry-livestock.ts:1644`).
- **Observable / recoverable:** critical tank alert and cooler enabling tool are published.
- **Settled / durable:** graded dump share and quality write-downs reconcile at Night.
- **Repeatable:** dry-off and re-lactation paths work in a second cycle.

## What works
Calibrated lactation, cold chain and quality all have live callers; discovery gap mitigated.

## What is broken or missing
No active finding. If standalone tool aliases are desired for external agents, that is a Low enhancement beyond the documented `manage_dairy` action surface.

## How to fix
Optional: register provider-visible aliases delegating to the `manage_dairy` handler (not required for the documented loop).
