# Stage 5 — Sale resolution

**Question:** trace `resolveCertificationSale`; is the premium actually paid
through the public tool?

## What the source shows

- `src/farmbench/engine/certifications.ts#resolveCertificationSale` returns
  `premiumPct`, `fraudCaught`, `suspendedApplicationIds`,
  `recordsIncompleteApplicationIds`, `premiumWithheldReason`, `saleUnits`,
  `enrolledAcres` and `prorationBasis`.
- It is invoked by the four public sale handlers named in stage 4; the
  livestock handler folds `(1 + certificationPremiumPct / 100)` into
  `settlementStageMultiplier` (`registry-livestock-sales.ts` line ~1212), the
  elevator ticket carries it as a certification premium line, and the specialty
  and channel paths add it to their settlement.
- A `CERTIFICATION_PREMIUM_WITHHELD` notice is emitted when records are
  incomplete or the claim is suspended.

## Verdict

**Works.** The premium reaches posted cash through the public tools, and a
withheld premium is disclosed.

## Evidence

Source-verified: `engine/certifications.ts#resolveCertificationSale`,
`tools/livestock/registry-livestock-sales.ts`, `tools/registry/logistics.ts`.
