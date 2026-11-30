# Stage 1: Orientation — input-bulk-buyer-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Market/input/machinery/fuel reads provider-visible | source-verified |
| Reachable | Active domains | source-verified |
| Executed | `get_input_market`/`get_observation`/machinery reads reach handlers | source-verified |
| Effective | Quotes, macro signals, stock, tank, deliveries, warnings published | source-verified |
| Observable | Shock warning absent in standard (IB-01) | source-verified |
| Settled | Read-only stage | source-verified |
| Repeatable | Deterministic reads | source-verified |

## Trace (source-verified)

Current quotes, commodity signals, stock, tank reserves and incoming deliveries are visible before buying; shock warnings are absent in standard because no shock seam is created (IB-01). No invented `buy_fuel` tool exists — yard restock is `refuel` without `machineId`.

## Positive path

An agent sees a shared honest quote used by both reads and mutations.

## Negative / guard path

A standard run shows no shock warning even under exposure.

## Exact source symbols

- `engine/observe.ts#buildObservation`
- `tools/registry/market-input-quote.ts`
- `tools/registry/machinery-logistics.ts#refuelToolEntry`
- `engine/systems.ts#catalogSystemOptions`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) IB-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`. Historical stage analysis above is retained; no runtime probe was run.
