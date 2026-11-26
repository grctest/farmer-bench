# Findings and fixes — option position

## F-01 — High (entity-critical) — provider schema omits `side` and `positionId`

`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` has 0 hits for `side`, `positionId`, `exercise`, `volatilityPct`, `underlyingPriceCents`, `floorPriceCentsPerUnit`. `src/farmbench/tools/registry.ts#fallbackInputSchema` closes generated schemas. `open_option` reads `side` (`advanced-systems.ts:685`) and `positionId` (`:691`), so a schema-conformant native provider cannot open a short position or choose an id; `settle_option` reads `positionId` and `exercise`. Dispatch validation uses the broader `validationSchemaFor(domain)` so text callers can still pass them — a provider/text parity gap.
**Fix:** add these keys to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`, or declare hand-written `inputSchema` for `open_option`/`settle_option` in `src/farmbench/tools/registry/advanced-systems.ts`.
**Positive:** exported `open_option` schema contains `side` and `positionId`; a `side:'short'` call opens a short with margin. **Negative:** caller `underlyingPriceCents` is still ignored and listed in `ignoredArgs`.

## F-09 — Medium — option expiry and enabling tool absent from observation

`src/farmbench/engine/observe-alerts.ts#namedDeadlines:378` has no option branch; `src/farmbench/tools/registry/advanced-systems.ts#get_options:196-226` returns positions and marks but never names `settle_option`. `OPTION_AUTO_SETTLED` notices exist (`financial-lifecycle.ts:133-140`) but only after expiry.
**Fix:** push an `option_expiry` deadline per open position in `namedDeadlines` with `enablingTool: 'settle_option'`, and add `enablingTool: 'settle_option'` to the `get_options` result.
**Positive:** an observation two days before expiry lists the deadline with an enabling tool. **Negative:** a closed position produces no deadline.

## F-13 — Medium (low relevance) — standing does not touch option premium

`src/farmbench/engine/options.ts` imports no reputation symbol; premium is volatility/time/strike derived (`quoteOptionPremiumCents:64`). Standing affects sale prices elsewhere (`market-sale-paths.ts:162`). No option-specific wiring is proposed because the premium is a market quote; recorded for cross-cutting consistency.
**Positive (if wired):** a low-standing counterparty would face a wider spread. **Negative:** today's premium is identical for any standing — no caller label can alter it.

## Non-findings (verified)

- `optionPremiumCentsPerUnit` uses volatility 20 default and a catalog floor; strike/quantity bounded.
- `shouldExerciseOption`, `settleOptionPosition`, `optionSettlementCashFlowCents` all have live callers in `financial-lifecycle.ts` and `advanced-systems.ts`.
- `settleOptionPosition` returns early on non-open positions; no duplicate settlement.
- `open_option`/`settle_option` derive underlying price from `marketPrice`, not caller input.
- No duplicate registrations for option tools.
