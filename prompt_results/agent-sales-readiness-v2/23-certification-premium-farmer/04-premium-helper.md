# Stage 4 — Premium helper

**Question:** find live callers of `certificationPremiumPct`; does it multiply a
settled price?

## What the source shows

- `src/farmbench/engine/certifications.ts#certificationPremiumPct` returns the best active premium for a crop, prorated by enrolled acres when sale units are supplied, optionally requiring complete records, matching livestock/outlet requirements.
- Callers: `#resolveCertificationSale` (twice: eligible and record-required), which is itself called by:
  - `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line ~906),
  - `tools/registry/logistics.ts` (`settle_elevator`, line ~1852),
  - `tools/registry/market-channels.ts` (line ~1179),
  - `tools/registry/markets-specialty.ts` (line ~1765).
- Each folds the returned `premiumPct` into the settlement amount (e.g.
  `(1 + certificationPremiumPct / 100)` in the livestock sale stage multiplier,
  and the ticket/specialty premium lines).

## Verdict

**Works.** The helper is on four live settlement paths, not advisory.

## Evidence

Source-verified: `engine/certifications.ts#certificationPremiumPct`,
`#resolveCertificationSale`; call sites above.
