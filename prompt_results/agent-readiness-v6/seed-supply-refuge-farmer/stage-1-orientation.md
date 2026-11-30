# Stage 1: Orientation — seed-supply-refuge-farmer

## Stage verdict

Partially functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Market/input observation registrations | source-verified |
| Reachable | Active domains, input seam | source-verified |
| Executed | `get_input_market`/`get_observation` reach handlers | source-verified |
| Effective | Stock/quotes/pending deliveries/ETAs published; shocks absent in standard | source-verified |
| Observable | Quotes + ETA + tiers + rationing in read | source-verified |
| Settled | Read-only stage | source-verified |
| Repeatable | Shock seam absent in standard (M-64-1) | source-verified |

## Trace (source-verified)

Quotes, stock, supplier tiers, pending deliveries, ETAs and seed shortages are visible before planting, but standard runs never carry visible shocks because the shock system is `realism_v1`-only (M-64-1).

## Positive path

An agent sees a live quote and ETA from persisted orders.

## Negative / guard path

A standard run shows no shock/rationing signal even when exposed.

## Exact source symbols

- `engine/observe.ts#buildObservation`
- `tools/registry/market-input-quote.ts`
- `engine/systems.ts#catalogSystemOptions`

## Stage finding

**M-64-1 (Medium):** shock seam absent in standard.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`.
Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/agronomy.ts`. Historical stage analysis above is retained; no runtime probe was run.
