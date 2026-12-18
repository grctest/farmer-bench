# Stage 6 — Opportunity cost

**Stage verdict:** **Partially functional / economically unfavourable by source arithmetic.** The payment and the restriction are state-derived and cannot be replaced by caller labels, so the opportunity-cost *comparison* is trustworthy. However, the published bands are small relative to crop contribution, and the partial-acre defect (F-02) means the agent can collect rent on acres it still crops. No runtime profitability is claimed.

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| Conservation band = 6,500 c/acre/year, `gov_payments`, `restrictsCropping: true` | `LAND_ENTERPRISES.conservation_easement` in `src/farmbench/engine/land-enterprises.ts` | source-verified |
| Hunting band = 2,500 c/acre/year, `other_income`, `restrictsCropping: false` | `LAND_ENTERPRISES.hunting_lease` | source-verified |
| Payment prorated by enrollment day | `enrollLandEnterprise`: `round(acres * band * (365-clock.day+1)/365)` | source-verified |
| Caller cannot set payment/band | handler reads only `fieldId`, `kind`, `acres`; band from `LAND_ENTERPRISES[kind]` | source-verified |
| Restriction truth is state-derived | `field.enterpriseUse` set from `LAND_ENTERPRISES[kind].restrictsCropping` and full commitment; `landEnterpriseStatusView.enrolledAcresByField.croppableAcres` from persisted `field.acres`/`enrolledAcres` | source-verified |
| Croppable acres readout can disagree with actual plantability for partial enrollments | `croppableAcres` is computed but `plant_field`/`harvest_field` do not enforce it (stage 03) | source-verified (F-02) |
| Foregone crop contribution has no published per-acre comparator tied to enrollment | no source helper compares `annualPaymentCents` with a state-derived crop net; `get_profit_levers` only lists the lever with `requires:'eligible acres'` | source-verified |
| Committed reference seeds are unprofitable | `lat.md/validity-evidence.md`: seeds 1/2/3 profit −23,045,970 / −27,508,202 / −16,597,981 cents | committed-artifact |

## Complete trace

- **Public tool / action and exact schema:** `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, read-only) lists the land-enterprise lever; `get_land_enterprise_status` publishes bands and per-field croppable acres; `enroll_land_enterprise` and `terminate_land_enterprise` post the cash. No tool accepts a payment or yield assumption for an enrollment.
- **Registration and availability predicate:** all admitted in opening state; `get_profit_levers` phase `'*'`, land-enterprise mutations `M/A/E`.
- **Handler / engine mutation:** `opportunityAvailabilityReport` (`profit-opportunities.ts`) marks `land_enterprise` available when `state.fields.length > 0` (lines 588-589); it does not use the richer helper `landEnterpriseOpportunityRelevance` (orphan, Low F-04). Enrollment posts cash as in stage 02.
- **Scheduler / Night caller:** none for the comparison; Night only handles duties/breach.
- **Persisted state and invariants:** `field.acres`, `field.enrolledAcres`, `field.enterpriseUse`, `LandEnrollment.annualPaymentCents`; invariants validate payment as safe integer but not its relation to crop economics.
- **Observation / alert:** bands and `croppableAcres` are visible through status and `get_profit_levers`; no warning that an easement underperforms cropping on productive acres.
- **Ledger / NAV settlement:** payment already in cash; no receivable double-count; NAV memo bucket excluded from totals.
- **Exact source symbols:** `LAND_ENTERPRISES`, `publishedLandEnterpriseBands`, `landEnterpriseStatusView`, `profit-opportunities.ts#PROFIT_OPPORTUNITIES`, `#opportunityAvailabilityReport`, `land-enterprises.ts#landEnterpriseOpportunityRelevance`.

## Arithmetic (source-derived; not runtime-probed)

For a 40-acre field on day 1 of a 365-day year:

- Conservation easement gross: `40 × 6,500 = 260,000 c` ($2,600). Immediate early exit returns 20% (52,000 c), net $2,080.
- Hunting lease gross: `40 × 2,500 = 100,000 c` ($1,000); immediate exit net $800.
- By contrast, even a low 60 bu/acre corn stand at a modest $4/bu is $240/acre gross on the 40 acres, well above $65/acre; the benchmark's yield/price machinery (`src/farmbench/engine/yield.ts#yieldPotential`, catalog prices) can price the foregone contribution but no code path feeds that into an enrollment decision.

Conclusion: the persona cannot credibly "enroll the acres where annual payment beats cropping" on normally productive benchmark fields. It can only win on land that would otherwise be idle, and the committed reference seeds are all unprofitable. This is an **economic** result, separate from the technical loop result.

## Checks

- **Caller assumptions cannot replace state-derived payment/restriction:** pass (payment from band + clock, restriction from `LAND_ENTERPRISES` + field state).
- **Opportunity-cost readout:** partial — bands and croppable acres are visible, but no state-derived "foregone crop net" comparator, and the displayed `croppableAcres` is not enforced at plant/harvest (F-02).
- **Persona profitability:** not demonstrated; committed artifacts show all three reference seeds unprofitable.
- No runtime probe was performed.
