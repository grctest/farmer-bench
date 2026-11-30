# Stage 3 — Conveyance

Waterway conveyance and sediment helpers are live, but the conveyance share reaches only a read-only readout, not the live erosion settlement; **source-verified**.

## Trace

- `src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare` (`:354-358`) = `clamp(waterwayFraction * 8 * waterwayCondition)`.
- `waterwaySedimentLossKgHa` (`:608-626`) computes `rain*slope*2*(1 - fraction*condition)`, capped at 5,000.
- `waterwaySedimentLossForField` (`:633-648`) multiplies that loss by `(1 - 0.25 * conveyance)` — the only place the share is applied.
- Live crop settlement (`src/farmbench/engine/agronomy.ts:993-1002`) calls **`waterwaySedimentLossKgHa` directly** (raw exposure only) and folds it into `erosionLossKgHa` / nightly soil debit; it does not apply `waterwayConveyanceShare`.
- The conveyance-aware helper is called only by the read-only tool `get_field_drainage`-style observability entry (`src/farmbench/tools/registry/observability.ts:2252`).

## Verdict

**Partial.** Sediment is priced and persisted, but the "single conveyance share carrying routed mass into the waterway" exists only in an observation number. See Y-F3.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: waterwayConveyanceShare (:361) and waterwaySedimentLossKgHa (:615) are consumed in live settlement; resolved.
