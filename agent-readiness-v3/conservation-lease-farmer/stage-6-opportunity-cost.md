# Stage 6 - Opportunity cost

**Question:** can the agent compare foregone crop value against enterprise payments on the same acres, using information available through the public tool surface?

**Intent:** the persona "enrols the acres where annual payments beat cropping". `lat.md/land-water.md#Reconsidered land enterprises` contrasts easement rent against crop production; `lat.md/catalog-domains.md#Schema and validation` says all revenue numbers ultimately come from catalogs/data; `lat.md/enterprise-economics.md#Ancillary income` and `lat.md/crops.md#Yield and harvest` are the alternative-value sources.

## What works now

- The engine encodes the relative magnitudes as constants: 6,500 cents per acre-year for an easement and 2,500 for a hunting lease (`src/farmbench/engine/land-enterprises.ts:16`). On the single 40-acre seed-1 field this produces a $2,600 easement payment or a $1,000 hunting-lease fee, both verified by the `amountCents` in probe results.
- The crop alternative is observable: `get_field_status`, soil/observation views, and `lat.md/crops.md#Yield and harvest` expose field acreage and crop state, and `get_profit_levers` lists `crop`/`plant_field` alongside `land_enterprise`/`enroll_land_enterprise` (35 levers in the probe). An agent that knows the payment from source can therefore make the comparison in principle.
- The easement's `restrictsCropping: true` versus the hunting lease's `false` is a real mechanical difference: only the easement sets `enterpriseUse`, so a hunting lease leaves the acres free to plant (subject to the normal work-order rules). This part of the opportunity cost is correctly modeled.

## What is broken or missing now

- **CL-01 (HIGH): the enterprise side of the comparison is not on the public surface.** No tool returns `annualPaymentCentsPerAcre`, `restrictsCropping`, or `EARLY_EXIT_CLAWBACK_SHARE`. `LAND_ENTERPRISES` has no consumers outside `land-enterprises.ts`. An agent cannot compute "$65/ac vs foregone corn revenue" without reading source, which violates the "published bands" design promise.
- **CL-04 (MEDIUM): the lever is missing from the observation.** With a four-item opportunity cap (`src/farmbench/engine/observe.ts:43,1143`) and index 26/relevance 0, `land_enterprise` never appears in the seed-1 observation (`poultry`, `crop`, `livestock_processing`, `herd`). A text-only agent relying on the observation will not even consider the comparison.
- **CL-02 (HIGH): the comparison is actively undermined by the missing work-order guard.** Because a planted crop on an easement field is accepted but never develops (stage 3), the agent cannot learn the foregone crop value by trying it: it pays seed and machine time for a stand that yields nothing. This makes the "easement beats cropping" decision unfalsifiable in-run.
- **CL-06 (MEDIUM): there is no recurring-payment or NAV treatment that would make multi-year compounding visible.** The payment is one cash credit at enrollment; `scoreFarmRun` has no land-enterprise bucket (`src/farmbench/engine/scoring.ts:419,465`). The opportunity cost is therefore a one-time $2,600, not an annual income stream in NAV.

## Exact fixes

- Publish the bands through `publishedLandEnterpriseBands()` and include them in `get_land_enterprise_status`, `get_profit_levers`, and the `enroll_land_enterprise` result, as specified in stages 1-2. Include `restrictsCropping` and the clawback share so the agent can price the restriction, not just the gross payment.
- Surface a side-by-side figure where the crop alternative already lives: add an optional `netEnterpriseVsCropCents` estimate to the land-enterprise lever in `profit-opportunities.ts`, derived from the field's current `cropStand`/catalog economics, with the caveat that it is a planning estimate and never reveals hidden yield.
- Apply the CL-02 work-order guard so the counterfactual "plant this field instead" either works or is explicitly rejected before resources are spent.
- Add a land-enterprise NAV/receivable bucket (CL-06) so repeated or renewed enrollments compound visibly in score rather than only as a one-time cash bump.
