# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Cash | `registry-livestock-sales.ts` posts revenue after the multipliers | source-verified |
| NAV | Unsold eggs remain inventory lots valued at book; sold lots settle at the priced revenue | source-verified |
| Standing | `recordSaleReputation` on sale completion | source-verified |
| Disclosure | Sale data includes `eggShellQualityMultiplier` and `eggHousingPremium` (1416-1435) | source-verified |
| Year-end magnitude | none | no run | not re-probed |

## Trace

The multipliers are applied before the ledger post and disclosed in the response, so a shell or
housing change is auditable from the sale record. The exact 365-day cash contribution is not
re-probed.

## Verdict: Functional (source-verified; magnitude not re-probed)
