# Verification - 25 identity-preserved settlement

## Method

Source-only audit. No app run, no dispatcher probe, no model provider, no full test suite or check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed".

## Sources read

- `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`, `README.md`.
- `src/farmbench/engine/specialty-contracts.ts`, `market-sale-paths.ts`, `markets.ts`, `observe-views.ts`, `sprayer-hygiene.ts`, `input-market.ts`.
- `src/farmbench/tools/registry/markets-specialty.ts`, `registry.ts`, `src/farmbench/catalog/data/crops/{alfalfa,potato,pumpkin,dry_bean,sunflower,canola,barley}.json`.

## Checks that passed (source trace)

- All six specialty tools are registered and mutate state (stage 2).
- Every identity gate fails closed on a missing record, and caller gate evidence is ignored (stages 3, 6).
- The premium cap is enforced in the settlement expression and paid in cash; caller price marks are ignored (stages 4, 7).
- Cash reflects gate outcome: premium on pass, zero on rejection, discounted canola on diversion (stage 7).

## Checks that failed

- Failed-lot discount is unreachable for most programmes (H1).
- Premium is applied per lot unit with no unit guard outside flowers (H2).
- Malting response reports a different figure than cash (M1).
- `allMet` includes a string (M2).

## Environment limitations

- No runtime probe: fixed-seed settlement amounts were not measured.
- `lat search` returned no results; sections were found by reading `lat.md/` and source directly.

No workspace I/O errors were encountered on the paths read.
