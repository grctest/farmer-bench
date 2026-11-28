# Stage 6 — Roll/carry — futures-curve farmer

**Status: GAP — no futures roll action exists.**

## What works
- An agent can close one expiry (`close_position`, using `futuresMarkPriceCents`) and open another (`buy_futures`, using `futuresQuoteCents`), realizing the deterministic mark-vs-entry spread. (**source-verified**)
- The spread is state-derived and caller prices are rejected (stage 7). (**source-verified**)

## Broken / missing
- There is no `roll_futures` action (source-verified search): `roll_forward_contract` (`tools/registry/advanced-systems.ts:997-...`) operates on forward-family marketing contracts, not `market.positions`. A roll is therefore two manually coordinated trades with no atomic fee/spread accounting. (**source-verified**)

## Fix
- Add `roll_futures` that closes the near position and opens a deferred one at engine quotes in one posting, with a published fee band (stage 5) and a reported capture spread.

## Evidence
- `tools/registry/markets.ts#buy_futures`, `#close_position`; `engine/market-system.ts#markFuturesToMarket`; absence of futures roll symbols in `src/` (source-verified search).
