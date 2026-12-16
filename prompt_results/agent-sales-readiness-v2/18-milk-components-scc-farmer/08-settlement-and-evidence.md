# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- The milk sale posts cash and reduces milk inventory; dump and spoilage shares reduce the posted amount; SCC rejection zeroes payable and returns a rejection code.
- Component/SCC multipliers are persisted on lots at collection, so the sale reconciles to lot truth.
- Tank physics, SCC uplift, components and market paths are deterministic per seed.
- No committed `--seed 1` artifact isolates the component/SCC/dump price path; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash transmission. Evidence gap: no artifact shows a high-SCC or warm-tank milk check versus a clean one.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
`engine/dairy-operations.ts#milkSettlementMultiplier`, `#milkSpoilageShare`.
Committed-artifact: `lat.md/livestock.md` "Dairy and processing".
Runtime-probed: none.
