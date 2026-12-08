# Findings and fixes

Ranked by severity.

---

## F18-1 (Low) — `valueCents` caller alias is neither applied nor echoed

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`
  (lines 332-342); echo guard `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs`
  (lines 161-186)
- **Why:** the dispatcher guarantees every attempted *rejected* price key is
  disclosed in `ignoredArgs`. `valueCents` is a lot-value alias an agent can
  attempt, but it is absent from `IGNORED_SALE_PRICE_ARGS`, `FINISHED_GOOD_PRICE_ARGS`,
  `PRODUCT_PRICE_ARGS` and the explicit extras, so it is not covered. No handler
  reads `input.valueCents` (only the internal `SettledLotPricingInput.valueCents`
  parameter, populated from the lot), so no cash is minted; the gap is that the
  attempt is silently dropped rather than reported, contradicting the
  "recorded rather than silently applied" contract.
- **Exact fix:** add `'valueCents'` (and `'value_cents'`, `'lotValueCents'`) to
  `REJECTED_PRICE_ARG_KEYS` in `input-schema-fallbacks.ts:332`, or add them to
  `IGNORED_SALE_PRICE_ARGS` in `engine/markets.ts:156`. Do not add a tool that
  legitimately consumes it to `PRICE_ARGS_USED_BY_TOOL`.
- **Positive regression:** invoking a sale tool with `valueCents: 9_999_999`
  returns `ignoredArgs` containing `valueCents` and the payable is unchanged.
- **Negative regression:** a normal sale without the alias has no `ignoredArgs`
  entry, and `settle_crop_share`/`place_limit_order` still accept their genuine
  price keys.
- **Fix assessment:** Valid as written. Add all three aliases (`valueCents`, `value_cents`, `lotValueCents`)
  to `REJECTED_PRICE_ARG_KEYS`, and do not add any tool to `PRICE_ARGS_USED_BY_TOOL` for them - no handler
  reads them from args. No other report in this batch depends on the alias being silent.
- Re-verified: `REJECTED_PRICE_ARG_KEYS` still omits `valueCents` (`src/farmbench/tools/input-schema-fallbacks.ts:332-342`),
  the echo guard still appends un-echoed attempted keys (`src/farmbench/runner/dispatcher.ts:161-186`, called
  at `:975`), and `input.valueCents` is still only the internal lot-derived pricing field
  (`src/farmbench/engine/market-sale-paths.ts:640-645`) (source-verified).

---

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F18-1 | Confirmed (Low); fix valid |

Counts: confirmed 1, corrected 0, invalidated 0, new 0. Verdict unchanged: Fully functional.

No new defect was found in the anti-mint area: the payable ceiling, zero-quote refusal, state-derived
grade table and caller-price echo guard all still hold as described in the stage documents.
