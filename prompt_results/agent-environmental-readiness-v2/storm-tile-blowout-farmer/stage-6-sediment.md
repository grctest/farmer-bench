# Stage 6 — Sediment

Are erosion/waterway losses (`waterwaySedimentLossKgHa`) settled with real consequences?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | computed in observability (`src/farmbench/tools/registry/observability.ts:2437`); not in `get_drainage_status` |
| Reachable | Yes | live agronomy path |
| Executed | Yes | `waterwaySedimentLossForField` called when managed and tiled (`src/farmbench/engine/agronomy.ts:1460-1467`) |
| Effective | Yes | added to erosion loss and debited from soil at Night (`agronomy.ts:1468-1484`) |
| Observable | Partial | waterway condition visible; kg/ha loss not in drainage status |
| Settled/durable | Yes | `applyErosionSoilDebit` writes soil state (`agronomy.ts:1478-1483`) |
| Repeatable/economical | Yes | per-night debit |

## Trace

- `waterwaySedimentLossKgHa` = `min(5000, rain*slope*2*(1 - fraction*condition))` (`src/farmbench/engine/tile-drainage.ts:618-636`).
- `waterwaySedimentLossForField` routes conveyance: `loss * (1 - 0.25*conveyance)` (`tile-drainage.ts:643-658`).
- Settlement: `erosionLossKgHa = erosionRateKgHa + waterwaySedimentKgHa`; at Night
  `nightlySoilLossKgHa = erosionLossKgHa / 365`, then `applyErosionSoilDebit(soil, nightly, 2, lossFraction)`
  (`agronomy.ts:1468-1484`).
- Persisted: `soil: erodedSoil` is written into the field (`agronomy.ts:1505`).

## What works

Sediment loss is not cosmetic: it is folded into the erosion stock and debited from soil each Night,
which feeds yield drag through the soil model. The conveyance share means a healthier waterway loses
less.

## What is broken or missing

- Only managed fields **with tile installed** compute waterway sediment (`agronomy.ts:1460-1461`);
  an un-tiled field with a degraded waterway contributes no waterway sediment term.
- Because repair never restores `waterwayCondition` (F-49-H1), the sediment term stays elevated for
  the rest of the run after a blowout.
- The agent cannot read the kg/ha figure from the drainage tool.

See finding F-49-M1.

## Fix

Compute waterway sediment for any managed field with `waterwayFraction > 0`, and expose the value in
`get_drainage_status`. Restore waterway condition on repair (F-49-H1).

## Source symbols

`src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossForField`,
`src/farmbench/engine/agronomy.ts:1460`. Evidence class: source-verified.
