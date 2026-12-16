# Findings and fixes — option position

Re-derived from commit `04d291f4c`.

## OPT-A — Medium [source-verified] — premium priced from the processor's standing

- Where: `src/farmbench/tools/registry/advanced-systems.ts#open_option` → `getReputationScore(state, COUNTERPARTY.processor)` → `src/farmbench/engine/options.ts#standingPriceFactor`.
- Why: the option instrument has no counterparty of its own; a meat processor's standing changes option premiums and option trading never improves the score it consumes.
- Fix: add an options-broker key to `COUNTERPARTY` (and seed it), pass that score, and document it in `lat.md`.
- Positive regression: broker score 85 yields a lower premium than score 50 for the identical contract/strike/close.
- Negative regression: a processor default does not change the option premium.

## OPT-B — Low [source-verified] — short-option margin calls lack a cure tool

- Where: `src/farmbench/engine/market-system.ts#postOptionMarginCalls` and `src/farmbench/engine/financial-lifecycle.ts` post the call straight from cash.
- Why: a cash-poor farm is pushed negative and silently swept by the operating line; there is no `deposit_option_margin`-style top-up.
- Fix: expose a margin-deposit tool (or name `borrow_operating_line` in the notice) and add regressions for a covered and an uncovered call.
- Positive regression: a shortfall is posted once and the notice names the cure tool.
- Negative regression: a second Night pass charges nothing more.

## Resolved / not re-reported

- OP-01 caller expiry/floor/volatility/exercise: now rejected or echoed (`ignoredArgs`).
- OP-02 stored premium includes the standing factor: source shows the premium is computed with `standingScore` before posting.
- OP-03 fractional quantity: caught as `VALIDATION_ERROR`, not a harness error.
- OP-04 floor on a plain option: intentionally echoed; documented Low limitation.
