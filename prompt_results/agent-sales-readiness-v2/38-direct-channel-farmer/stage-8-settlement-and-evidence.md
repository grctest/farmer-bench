# Stage 8: Settlement and evidence

Does a fixed-seed 365-day year show premium-net-of-labour value landing?

## Design intent

lat.md/validity-evidence#Baselines: committed reference year is the settlement proof.

## Source-verified evidence

- `docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios; none is a direct/CSA/food-hub scenario, and `src/farmbench/runner/scripted.ts` never calls `sell_direct`.
- The cash chain is source-verified only: `market-channels.ts:928-998` → `sellSpotLot` → ledger → `recordBuyerSale`.
- Fixed-seed probe was attempted and blocked by EIO (README Probe note); no runtime result claimed.

## Verdict

GAP — real in code, unproven by the committed reference year.

## Finding (MEDIUM)

No reference scenario compares a standing-scaled premium sale against its labour debit.

**Evidence:** scripted-year-baseline.json mechanic scenario list; scripted.ts

**Fix:** Add a `direct_channel_sale` scenario that lists channels, sells through `direct_csa`, attempts an over-capacity sale, and asserts cash delta = premium settlement − labour; commit it to the baseline.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
