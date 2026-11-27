# Stage 8 — Settlement and evidence

The final question is whether the quality premium lands in cash/receivables/NAV/buyer standing over a real 365-day year. Cash and NAV transmission is wired; standing ignores quality; the committed baseline no longer supports the v1 "profitable on all seeds" claim.

## What works

- Specialty settlement posts cash and consumes the graded lot (`markets-specialty.ts:1228-1245` → `postSpecialtySettlement`), and spot sales post balanced ledger entries to `cash`/`inventory`/`livestock_sales` via `postLedgerEntry`; `finance.cashCents` is recomputed from the posted ledger.
- The lot's book value embeds `maltingFactor` (`crop-completion.ts:1091`) and its realized test weight/protein (`:1114,1145`), so harvest quality travels into NAV even before sale. [[lat.md/enterprise-economics#Chains and sale paths]]
- `recordSaleReputation` (`tools/registry/livestock/registry-livestock-sales.ts:877`, `reputation.ts:154-161`) is called after product sales, and `reputationPriceMultiplier` (`reputation.ts:61`) feeds one-way into crop quotes through `settledLotPriceCents` (`market-sale-paths.ts:123-135`).
- Committed artifact `docs/reference/scripted-year-baseline.json` records completed 365-day runs for seeds 1–3 with `finalHash`, `ledgerBalanced` scenarios and `profitable` flags checked against recomputed profit by `scripts/check-reference-year.ts` (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- Grade/protein never enter the standing delta; `recordSaleReputation` uses a flat +1 (+2 above 50,000¢), so a malting premium cannot improve the buyer terms the agent receives (F-06).
- The committed artifact reports seed 1 **unprofitable** (−470,673¢) and only one harvested crop lot; it exercises `pulse_grain_sale`, not a quality-banded season. No committed evidence isolates the protein-premium contribution.
- `README.md:3` and `lat.md/validity-evidence.md:11` quote profit figures (−478,835 / +945,707 / +1,469,650) that differ from the committed artifact (−470,673 / +883,993 / +1,511,275) — documentation drift (F-08).
- No runtime probe could be re-executed (F-09).

## How to fix

Add a quality-year driver scenario with a persisted protein spec and assert the delta in cash/NAV plus a standing change; refresh the prose profit figures from the artifact.

## Evidence

- `src/farmbench/tools/registry/markets-specialty.ts:1228-1245`, `reputation.ts:61,154-161`, `market-sale-paths.ts:123-135`.
- `docs/reference/scripted-year-baseline.json` attempts `[0]-[2]`; `README.md:3`; `lat.md/validity-evidence.md:11`.
- Probe unavailable (F-09). [[lat.md/marketing-channels#Direct channels]]
