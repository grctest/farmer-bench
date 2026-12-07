# Stage 2 - Opening and eligibility

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Tool | `buy_futures` (`crop`, `qty`/`quantityBu`, `side`, `deliveryDay`) | `tools/registry/markets.ts:1050-1188` | source-verified |
| Phase | `M/A/E` | `markets.ts:1053` | source-verified |
| Crop gate | ornamental/flower crops refused (`bushelOnlyCropBlock`) | `markets.ts:1060-1063` | source-verified |
| Price source | engine `futuresQuoteCents`, never caller price | `markets.ts:1083-1090` | source-verified |
| Quantity gate | finite and > 0 | `markets.ts:1098-1105` | source-verified |
| Side gate | `long`/`short` only | `markets.ts:1106-1110` | source-verified |
| Cash gate | `cashCents >= marginCents` else `INSUFFICIENT_FUNDS` | `markets.ts:1116-1122` | source-verified |
| Unique id | `FUT-<year>-<day>-<seq>` | `markets.ts:1135` | source-verified |
| Cash posting | debit `margin`, credit `cash` once | `markets.ts:1149-1165` | source-verified |

## Trace

A rejected opening returns the original `state` with a specific code (`INVALID_HEDGE`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`) and posts nothing. A successful opening appends one `FuturesPosition` with id, crop, side, quantity, entry price, margin and absolute expiry (`expiryDay` + `expiryYearIndex`, `markets.ts:1136-1148`). Delivery day is validated to 1..365 (`markets.ts:1123-1134`).

## Gap

Caller-supplied price aliases (`priceCents`, `markCents`, ...) are silently ignored: no `ignoredArgs` is reported, unlike the sale tools (`IGNORED_SALE_PRICE_ARGS`, `markets.ts:156-168`). Low finding.

## Stage verdict

**Fully functional.** Eligibility, capacity (cash), unique id and single posting are present; rejection is non-destructive.
