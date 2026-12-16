# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- Egg revenue is posted to cash by the sale handler, with the shell/housing multiplier applied; the grade haircut is in the unit price. Inventory is reduced.
- Unsold egg lots are marked at graded value in NAV.
- The layer shell quality, housing kind and market path are deterministic per seed.
- No committed `--seed 1` artifact isolates the shell/housing multiplier; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash transmission. Evidence gap: no artifact compares intact vs. broken shells or range vs. confinement.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
`engine/market-sale-paths.ts#settledLotPriceCents`.
Committed-artifact: `lat.md/community-welfare.md` "Housing and pasture".
Runtime-probed: none.
