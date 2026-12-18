# Stage 3 - Basis rejection

**Question:** is a caller-supplied basis ignored in favour of the engine quote, with a
clear rejection?
**Verdict: PARTIAL.** `settle_elevator` rejects and echoes caller basis/price correctly.
`sell_spot` silently drops the same arguments, and `get_elevator_matrix` rejects all
extra arguments generically.

## What works

- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts`) never reads a caller
  price into settlement: `realizedPriceCentsPerBu` comes from
  `destinationRealizedPriceCents` over the engine ranking, then
  `settledLotPriceCents` and `applyReputationTermsToSettlement`. Caller
  `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` are listed in
  `ignoredArgs` on success.
- Seed-1 probe on a synthetic elevator corn lot (1,000 bu, 15.5%): with no extras
  `settlementCents = 452895`; with
  `{priceCentsPerBu:9999, basisCentsPerBu:999, premiumCentsPerBu:999}` the result is
  identical `452895` and `ignoredArgs = ["priceCentsPerBu","basisCentsPerBu",
  "premiumCentsPerBu"]`.
- The legacy no-lot form (`quantityBu`/`priceCentsPerBu`) returns `PREVIEW_ONLY` and
  posts no cash, ledger or inventory (probed: `settlementCents: 50000`,
  `"no lot: no cash, ledger or inventory mutation"`).

## What is broken or missing for an AI agent

1. **`sell_spot` silently ignores basis/premium/price aliases.** Its deny-list is
   `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, which contains
   `priceCents`, `price`, `premiumCents` and others but not `priceCentsPerBu`,
   `basisCentsPerBu` or `premiumCentsPerBu`. Those keys are accepted by the dispatch
   validation schema (they exist on `settle_elevator`'s domain surface) but neither read
   nor echoed by `sell_spot`. Seed-1 probe: three separate `sell_spot` calls with each
   key returned `OK`, `ignoredArgs: undefined`, identical `price 460` and
   `net 226380`. This violates the project's own ignored-argument policy
   (`src/farmbench/runner/tool-validation.ts#unsupportedToolArgs`).
2. **`get_elevator_matrix` has no basis argument at all.** A caller basis is rejected
   only as a generic additional property (`VALIDATION_ERROR`, path `""`), and
   `rankHaulDestinations`'s sixth `overrides` parameter - the one place a basis could
   be injected - is never passed by any live caller. It is not reachable through a
   public barrel (`src/farmbench/public/ops-tools.ts` exports only the dry-run
   helpers, registry lookups and `TOOL_REGISTRY`).
3. **`engineBuyerTermsOverrides` has no writer.** It reads
   `extendedSystems.marketSalePaths.buyerTermsOverrides`
   (`logistics.ts#engineBuyerTermsOverrides`), but no module in `src/farmbench` ever
   writes that key, so the moisture-discount/premium override seam is dead.

## How to fix

- Add `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` (and their snake/camel
  aliases) to `IGNORED_SALE_PRICE_ARGS`, or reject them in `sell_spot` the way
  `priceCentsPerBu` is rejected by `CALLER_PRICING_IGNORED` in
  `markets-tool-sell-spot.ts#attemptedSpotPriceArgs`.
- Either give `buyerTermsOverrides` a state-derived writer or delete the read; a dead
  override seam is a future caller-injection hole.
- Publish `rankHaulDestinations`'s `overrides` as engine-only (not exported) if it must
  stay.

## Evidence

- Probe (seed 1): `settle_elevator` basis/premium/price echo - identical settlement and
  `ignoredArgs` as above.
- Probe (seed 1): `sell_spot {crop:'corn', lotId, quantity:500, basisCentsPerBu:999}`,
  `{premiumCentsPerBu:999}` and `{priceCentsPerBu:9999}` all `OK` with
  `ignoredArgs: undefined` and identical `net 226380`.
- Grep: `buyerTermsOverrides` appears only at its read site
  (`src/farmbench/tools/registry/logistics.ts` line 341).
