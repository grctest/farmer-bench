# Stage 9 — Sale and price by quality

Verdict: works. Evidence: source-verified.

`livestockSaleGate:274-411` blocks on standstill, quarantine, withdrawal, disease and maturity before any cash moves; `cullClassForHerd:1387-1399` provides a `prime`/`spent_hen` signal (B-F5: no broiler `market_ready` class). `processorDeliveryAcceptance:738-781` prices from persisted weight and state-derived grade, with canonical grade discounts (`grade-discounts.ts`); caller-supplied weight/grade/price arguments are ignored.

Settlement posts cash once via `postLedgerEntry` on the sale tool path; `assertStateInvariants` rejects a sold batch remaining in inventory. `live_sale_only` is enforced by absence of daily accrual rather than a named gate (B-F1). Guard paths return specific non-destructive codes with enabling tools.
