# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- Welfare multipliers are applied to posted cash at product sale and processor settlement; processor refusal leaves cash and head unchanged.
- Herd welfare is recomputed from persisted care/housing/health state, so the score is auditable and deterministic per seed (seeded disease/care draws).
- The herd detail publishes the band and the report publishes components; `get_nav_breakdown` carries the herd bucket.
- No committed `--seed 1` artifact isolates a welfare-band sale; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash transmission. Evidence gap: no artifact compares high- vs low-welfare sale and processor acceptance.

## Evidence

Source-verified: `engine/livestock-welfare.ts#herdWelfare`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
`engine/livestock-processing.ts#processorDeliveryAcceptance`.
Committed-artifact: `lat.md/livestock-systems.md` "Welfare and husbandry".
Runtime-probed: none.
