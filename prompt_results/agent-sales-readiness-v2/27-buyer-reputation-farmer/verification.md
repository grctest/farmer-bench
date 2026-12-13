# Verification - 27 buyer reputation

## Method

Source-only audit. No app run, no dispatcher probe, no model provider, no full test suite or check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed".

## Sources read

- `lat.md/community-welfare.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `README.md`.
- `src/farmbench/engine/reputation.ts`, `buyer-standing.ts`, `market-system.ts`, `marketing-contracts.ts`, `elevator.ts`, `market-sale-paths.ts`, `consultation.ts`, `credit.ts`, `apiary-quality.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `state/types.ts`.
- `src/farmbench/tools/registry/community.ts`, `market-channels.ts`, `advanced-systems.ts`, `logistics.ts`, `markets-tool-sell-spot.ts`, `markets.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `registry-livestock.ts`.

## Checks that passed (source trace)

- Reputation is persisted, bounded state with writers and readers (stage 2).
- `reputationPriceMultiplier` and `reputationTermsMultiplier` have live settlement callers (stages 3-4).
- A listed buyer is blocked at the elevator and forward settlement; a suspended honey buyer is blocked at the honey sale (stage 7).
- Successful sales and defaults durably move the record (stage 5).

## Checks that failed

- Buyer default is unreachable (M1).
- Buyer-default reputation is inverted (M2).
- `counterpartySalePriceCents` is dead (M3).
- Appeal always granted (M4).

## Environment limitations

- No runtime probe: fixed-seed prices and standing values were not measured.
- `lat search` returned no results; sections were found by reading `lat.md/` and source directly.

No workspace I/O errors were encountered on the paths read.
