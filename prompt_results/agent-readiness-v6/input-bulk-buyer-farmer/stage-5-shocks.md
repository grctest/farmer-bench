# Stage 5: Shocks — input-bulk-buyer-farmer

## Stage verdict

Not functional in standard ruleset (High IB-01)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Shock seam only when created | source-verified |
| Reachable | Created only for `realism_v1` (IB-01) | source-verified |
| Executed | Shock TickSystem runs only when created | source-verified |
| Effective | Helpers exist but no standard caller | source-verified |
| Observable | No shock warning in standard | source-verified |
| Settled | No shock-driven settlement in standard | source-verified |
| Repeatable | Shock seam absent in standard | source-verified |

## Trace (source-verified)

Supply-shock helpers and signal advice exist, but `catalogSystemOptions` creates no shock system in standard, so price shocks, strikes and rationing never reach live quotes or deliveries. The persona's buy-low-through-shocks edge is absent in standard play.

## Positive path

A standard-equivalent shock-enabled run shows raised quotes and rationed fills.

## Negative / guard path

A neutral standard run shows unchanged quotes (IB-01).

## Exact source symbols

- `engine/systems.ts#catalogSystemOptions#createStandardSystems`
- `engine/supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity`
- `engine/info-network.ts#adviceObservation`

## Stage finding

**IB-01 (High):** standard runs have no shocks.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) IB-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`. Historical stage analysis above is retained; no runtime probe was run.
