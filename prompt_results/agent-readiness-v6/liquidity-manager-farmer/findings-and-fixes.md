# Findings and fixes - liquidity manager

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## F34-02 - High - An unconsented operating-line draw writes a permanent breach marker (shared with LEND-01)

- **Evidence (SV):** `src/farmbench/engine/credit.ts#COVENANT_COLLATERAL_SALE_MARKER` and `#withCovenantMarker`, consulted by `src/farmbench/engine/lender.ts#checkLenderCovenants`; the marker is written to `programsState.applications` and is not cleared by repayment or by a later consent. Prompt 43's prior note LEND-01 reports it as still open.
- **Impact:** one draw before filing or consent keeps the farm in breach in later years, raising rates and risking default even after the cash need is gone. It is not observable as a removable item.
- **Fix:** scope the marker to the draw/loan id, clear it when the draw is repaid or consent is recorded, and name `file_lender_package` in the refusal.
- **Positive regression:** draw without consent, repay, then request consent; the next covenant check shows no breach.
- **Negative regression:** an outstanding unconsented draw still breaches.

## V34-02 - Medium - Lender and credit status what-if shapes differ

- **Evidence (SV):** `get_lender_status` (`src/farmbench/tools/registry/finance.ts:1492-1580`) reads `whatIf`, `receivablesCents`, `inventoryCents`, `haircutPct`, `debtCents`, `ebitdaCents`, `maxRatio`, `guaranteePct`; `get_credit_status` (line 1254) has its own argument set and does not share these names.
- **Impact:** an agent comparing the two readouts cannot pass the same hypothetical to both, and may mistake one for the other.
- **Fix:** define one shared what-if argument shape (a `LenderWhatIf` type) in `input-schema-fallbacks.ts` and pass it to both handlers; label non-modeled fields.
- **Positive regression:** the same `whatIf` object yields consistent borrowing-base/breach results from both tools.
- **Negative regression:** non-what-if calls ignore the keys and echo them.

## V34-03 - Low - Cash-flow projection is payables-only

- **Evidence (SV):** `src/farmbench/tools/registry/finance.ts:223-231,1195,1238`: description and result state payables-only with `receivablesModeled: false`.
- **Impact:** disclosed, but a liquidity persona may under-estimate inflows.
- **Fix:** add an optional receivables leg from `buildCashFlowReport` or a separate `projectedInflowsCents` field with its own basis label.
- **Positive regression:** a booked deferred-payment receivable raises the projected balance.
- **Negative regression:** with no receivables the result is byte-identical.
