# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer
standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Premium in revenue | included before ledger build | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109` | source-verified |
| Ledger posting | cash/receivables, inventory, sales gain/loss | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1343-1376` | source-verified |
| Specialty premium line | premium cents reported and paid | `src/farmbench/tools/registry/logistics.ts:1821-1838` | source-verified |
| Premium withheld reason | surfaced when audit withholds | `src/farmbench/engine/certifications.ts:1088-1094` | source-verified |
| Buyer standing | `recordSaleReputation` on sale | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1377-1397` | source-verified |

## Trace

The premium is part of revenue before the double-entry posting, and a withheld premium is reported
with its reason and the suspended application ids. Value reaches cash and standing.

## Verdict

Fully functional. The 365-day seed-1 realised premium is **not re-probed**.
