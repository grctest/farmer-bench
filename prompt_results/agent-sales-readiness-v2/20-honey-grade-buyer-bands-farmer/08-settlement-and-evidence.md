# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- The honey sale posts cash and reduces the honey lot; the grade haircut and band multiplier are inside the posted amount; capacity refusals leave inventory intact.
- `recordBuyerSale`/contract fulfilment moves buyer standing over the season, which feeds the band (and thus the cap/premium) next time.
- Hive state, bloom, grade and market prices are deterministic per seed.
- No committed `--seed 1` artifact isolates a grade/band honey sale; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash and standing transmission. Evidence gap: no artifact records the grade/band price steps.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
`engine/apiary-quality.ts#buyerChannelGate`.
Committed-artifact: `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`
("Apiary quality"). Runtime-probed: none.
