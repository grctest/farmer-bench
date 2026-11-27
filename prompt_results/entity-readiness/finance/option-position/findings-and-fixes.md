# Findings and fixes — `option position`

## OP-01 — Medium — caller-controlled expiry and floor in `open_option`

- **Finding:** `src/farmbench/tools/registry/advanced-systems.ts:709-744` reads `expiresYearIndex`, `expiresDay` and `floorPriceCentsPerUnit` from args. Expiry is bounded only by `isYear`/`isDay` (`options.ts:549-556`), so an agent can set a far-future expiry, increasing time value and premium. The floor is persisted but unused (OP-04).
- **Fix:** derive expiry from the catalog contract `expiry_day` and the clock, or clamp to a published maximum tenor; ignore `floorPriceCentsPerUnit` and echo it in `ignoredArgs` (`advanced-systems.ts:709-744`).
- **Positive regression:** an option opens with the catalog expiry and engine-quoted premium; **negative:** a far-future caller expiry is ignored/refused with no premium change.

## OP-02 — Medium — stored premium omits the standing factor paid at open

- **Finding:** `advanced-systems.ts:753-761` pays premium from `optionPremiumTotalCents(..., getReputationScore(state, COUNTERPARTY.processor))`, but `openOptionPosition` (`options.ts:201-258`, premium computed at `:212-218`) has no `standingScore` parameter and stores `optionPremiumCentsPerUnit` at the unadjusted quote. `settleOptionPosition` (`:409`) and `optionSettlementCashFlowCents` (`:473`) read the stored value. At non-neutral standing the ledger cash and the position basis diverge.
- **Fix:** add `standingScore` to `OptionOpenInput`, pass it through `optionPremiumCentsPerUnit` in `openOptionPosition`, or pass the engine-quoted per-unit premium from the handler into the position at open (`options.ts:212-218`, `advanced-systems.ts:725-745`).
- **Positive regression:** at any standing, stored premium × quantity equals the ledger premium; **negative:** a low standing widens both equally.

## OP-03 — Medium — fractional quantity misclassified as harness fault

- **Finding:** `options.ts#requirePositiveQuantity` (`:542-546`) checks only `Number.isFinite` and `> 0`; a fractional quantity yields a fractional premium from `optionPremiumTotalCents`, and `ledger.ts#validateEntries` (`:411-415`) requires positive safe integers. The resulting `TypeError` maps to `HARNESS_ERROR` instead of `VALIDATION_ERROR`.
- **Fix:** require a positive safe integer with an upper bound in `requirePositiveQuantity` and throw `ToolInputError`.
- **Positive regression:** integer quantity posts balanced integer legs; **negative:** fractional quantity returns `VALIDATION_ERROR` with unchanged cash/positions.

## OP-04 — Low — `floorPriceCentsPerUnit` is dead on the position

- **Finding:** `options.ts:255-257` stamps the caller floor on the position; the only consumer of that key in the codebase is `structuredMarketingPayoffCents` for min-price contracts (`:511-524`), not option settlement or marks.
- **Fix:** either wire the floor into an engine-authoritative payoff (subject to OP-01) or stop storing it and echo it as ignored.
- **Positive regression:** a published floor changes payoff only through a live, bounded seam; **negative:** no floor field persists without a consumer.

## OP-05 — Medium — entity economics not evidenced

- **Finding:** no seed-1 option driver or published net premium/exercise figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence.
- **Fix:** add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed cash and two-year continuity.
- **Positive regression:** recomputed cash matches ledger; **negative:** forged mark cannot alter it.

## Verified present (no finding)

`optionPremiumCentsPerUnit` default volatility 20 and catalog floor (`options.ts:48-57,90,136-161`), `standingPriceFactor` wired from persisted processor reputation (`advanced-systems.ts:760`), engine-close-only settlement with caller mark/exercise ignored (`:882-897`), `optionSettlementCashFlowCents` live in `financial-lifecycle.ts:24,93`, Night auto-settlement/margin calls (`:77-206`), covenant constants/lien gate (`lender.ts:66-88,661-691`), balanced ledger and advanced-systems invariants.
