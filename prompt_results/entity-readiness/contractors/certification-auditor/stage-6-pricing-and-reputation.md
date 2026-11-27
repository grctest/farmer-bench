# Stage 6 — Pricing and reputation

**Question.** Are premium percentages (18/9/8/10/12/6) applied by `resolveCertificationSale`, can they be caller-supplied, do per-acre costs debit once, do audit probabilities shape real risk, and can standing override a certified price?

**Stage verdict.** **Partially functional.** Premiums come from catalog truth and are non-callable; fees post once. But all programs use `crop_ids:['*']`, so a crop program pays on any product/outlet despite its catalog description, and five programs' probabilities never shape Night risk. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Premiums from catalog, not caller | `definitions` sourced from `context.catalog.certifications.certifications` at `markets-tool-sell-spot.ts:267-268`, `market-channels.ts:366-367`, `registry-livestock-sales.ts:530-531`; `certificationPremiumPct:182-205` reads `definition.premium_pct` | source-verified | Effective ✓ |
| Percentages match published table | `catalog/data/certifications/certifications.json:9-11,22-24,35-37,48-50,61-63,74-76` (18/9/8/10/12/6) | source-verified | Exposed ✓ |
| Fees debit once per application | `registry/certification.ts:103-142` with `ALREADY_ENROLLED` guard `:66-80`; ledger posting `:110-125` | source-verified | Settled ✓ |
| Audit probabilities shape risk at sale | `certificationAuditFires:245-257` compares the seeded draw to `definition.audit_probability_pct/100`; sale call at `:569-575` with catalog definitions | source-verified | Effective ✓ |
| Audit probabilities ignored at Night for 5 programs | `lending-night.ts:121` passes `certificationsWithTransitional([])` ⇒ only the fallback 35% definition | source-verified | Effective ✗ (CA-01) |
| Standing cannot override certified premium | `market-channels.ts:660-677` computes `channelPrice` with standing, then multiplies by `(1 + certificationOutcome.premiumPct/100)`; `settledLotPriceCents` uses `counterpartyScore` only inside the base price | source-verified | Effective ✓ |
| Program eligibility is universal, not product-specific | all six `crop_ids:["*"]` (`certifications.json:13,26,39,52,65,78`) and `certificationCoversCrop:143-150`; `cropId: productId` on livestock sales (`registry-livestock-sales.ts:535`) | source-verified | Effective ✗ (CA-07) |
| Premium not scaled by enrolled acres | sale multipliers at `:437`, `market-channels.ts:676`, `registry-livestock-sales.ts:747` use only `premiumPct` | source-verified | Economical ✗ (CA-04) |

## Full trace

- **Public tool/action + exact schema.** Sale tools expose no `premiumPct`/`priceCents` argument that reaches certification; `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:18-29`) covers caller price aliases elsewhere.
- **Registration / availability predicate.** Same sale registrations as stage 2; `sell_product` gated on livestock domain (`registry.ts:485-516`).
- **Handler.** `resolveCertificationSale` returns `premiumPct`; sale handlers apply it to the settled price after grade/standing adjustments.
- **Engine mutation.** Premium increases sale cash through `sellSpotLot`; fee decreases cash through `postLedgerEntry`; fraud suspension mutates certification status.
- **Scheduler / Night caller.** Night audit definition bug as above; no pricing system reads certification status directly (`engine/markets.ts#sellSpot` has no certification input).
- **Persisted state + invariants.** `definition.premium_pct`, `fee_cents_per_acre`, `audit_probability_pct` are catalog values validated by `catalog/schemas.ts:350-360`; `assertCertifications` guards stored fee cents.
- **Observation / alert.** `get_certifications` publishes `premiumPct`, `feeCentsPerAcre` (`:225-232`) but not audit probability; sale result data echoes `certificationPremiumPct`.
- **Ledger / NAV settlement.** Fee debit `marketing`, credit `cash`; premium embedded in sale revenue; no separate receivable.
- **Exact source symbols.** `certificationPremiumPct:182`, `certificationCoversCrop:143`, `certificationAuditFires:239`, `resolveCertificationSale:514`, `postLedgerEntry:132`, `directSalePriceCents` call `market-channels.ts:660`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

`CA-07` (universal crop coverage), `CA-01` (Night probability gap), `CA-04` (acres/premium decoupling) in [findings-and-fixes.md](findings-and-fixes.md).
