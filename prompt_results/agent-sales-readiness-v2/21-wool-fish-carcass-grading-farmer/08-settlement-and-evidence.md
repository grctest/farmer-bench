# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- Wool sales, fish sales, processor payouts and auction/cull outlets post cash and reduce inventory/herd head through the ledger; price multipliers and acceptance gates are inside the posted amounts.
- Rejected loads leave cash and head unchanged.
- Product grades, pond health, herd weights and market paths are deterministic per seed.
- No committed `--seed 1` artifact isolates a wool/fish/carcass sale; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash transmission. Evidence gap: no artifact compares dressing yields or fish grades.

## Evidence

Source-verified: `tools/registry/animal-care.ts`,
`tools/registry/crop-animal-expansion.ts` (`sell_fish`),
`engine/livestock-processing.ts#processorDeliveryAcceptance`.
Committed-artifact: `lat.md/livestock.md`, `lat.md/livestock-systems.md`
("Movement, processing, and reportables"). Runtime-probed: none.
