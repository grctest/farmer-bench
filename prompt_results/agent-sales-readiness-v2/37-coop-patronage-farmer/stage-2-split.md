# Stage 2 - Split

Does `patronageSplitCents` with `PATRONAGE_CASH_PCT` pay exactly half cash and half equity?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helper | `patronageSplitCents` (`src/farmbench/engine/coop.ts:73-89`) | source-verified |
| Constant | `PATRONAGE_CASH_PCT = 0.5` (`src/farmbench/engine/coop.ts:14`) | source-verified |
| Live caller - delivery | `src/farmbench/tools/registry/community.ts:726-728` | source-verified |
| Live caller - Night | `src/farmbench/engine/finance/transfers-night.ts:73` | source-verified |
| Night reachable | `patronageNight` called from `src/farmbench/engine/finance-system.ts:181` | source-verified |
| Night effective | only when `day === 365` and `lastPatronageYearIndex !== yearIndex` and eligible bushels > 0 | source-verified |

## Trace

- `patronageSplitCents(total, 0.5)` returns `cashCents = round(total*0.5)` and `equityCents = round(total) - cashCents`, so the two halves always sum to the rounded total.
- At delivery the cash half posts `cash / coop_patronage` and the equity half posts `coop_equity / coop_patronage` (`community.ts:730-767`).
- At Night the same split posts to the same accounts (`transfers-night.ts:100-141`).
- The caller cannot supply a rate or share: `patronageCents` is called with the published constant in the delivery handler, and `PATRONAGE_CASH_PCT` is a literal at the Night call site.

## Result

Functional at delivery. The Night split is wired but unreachable in a fresh run because `deliveredBushels === patronizedBushels` after every delivery (F37-01). Rounding is conservative (cash rounded, equity takes the remainder).
