# Verification - 29 spot-sale anti-mint

## Method

Source-only audit. No app run, no dispatcher probe, no model provider, no full test suite or check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed".

## Sources read

- `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `README.md`.
- `src/farmbench/engine/markets.ts`, `market-system.ts`, `market-sale-paths.ts`, `transaction-friction.ts`, `negotiation.ts`, `crop-quality.ts`, `elevator.ts`, `observe.ts`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `markets.ts`, `market-channels.ts`, `logistics.ts`, `advanced-systems.ts`, `community.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.

## Checks that passed (source trace)

- `sell_spot` is a registered, reachable tool with a real handler (stage 2).
- Caller price fields are rejected before settlement on spot and livestock product sales (stages 3, 6).
- `sellSpotLot` settles the engine quote for any non-state-derived caller and keeps sample-grade lots at the quote (stage 4).
- Friction is posted to cash through the ledger (stage 5).
- Inventory is consumed in the same settlement that credits cash (stage 7).

## Checks that failed

- `counterpartySalePriceCents` is dead (M1).
- The state-derived price seam is caller-trusted (M2).
- Bounded caller price influence remains elsewhere and the rejection lacks an enabling tool (M3).

## Environment limitations

- No runtime probe: fixed-seed tickets and cash deltas were not measured.
- `lat search` returned no results; sections were found by reading `lat.md/` and source directly.

No workspace I/O errors were encountered on the paths read.
