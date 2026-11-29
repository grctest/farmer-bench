# Stage 4: Shocks — seed-supply-refuge-farmer

## Stage verdict

Not functional in standard ruleset

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Shock registrations/reads only when seam present | source-verified |
| Reachable | Seam created only for `realism_v1` (M-64-1) | source-verified |
| Executed | Shock TickSystem runs only when created | source-verified |
| Effective | Multiplier/rationing helpers exist but no standard caller | source-verified |
| Observable | No shock warning in standard | source-verified |
| Settled | No shock-driven settlement in standard | source-verified |
| Repeatable | Shock seam absent in standard | source-verified |

## Trace (source-verified)

Shock helpers (`supplyShockPriceMultiplier`, `rationedSupplyQuantity`, `activeRationingShock`) exist and are consumed by quotes/orders when a seam exists, but `catalogSystemOptions` creates the seam only for `realism_v1`; standard supply-security play is unaffected by shocks.

## Positive path

A `realism_v1` standard-equivalent run shows shocked quotes and rationed fills.

## Negative / guard path

A neutral standard run shows unchanged quotes and no rationing (M-64-1).

## Exact source symbols

- `engine/systems.ts#catalogSystemOptions#createStandardSystems`
- `engine/supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity`

## Stage finding

**M-64-1 (Medium):** standard runs have no shocks.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
