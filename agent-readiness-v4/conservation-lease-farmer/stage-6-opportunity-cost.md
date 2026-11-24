# Stage 6 — Opportunity cost (v4)

**Works now (improved).** The opportunity slice expanded from 4 to 8 entries (`src/farmbench/engine/observe.ts:10`) with persona-critical levers reserved (`:13-52`), and `land_enterprise` now has state-derived relevance in `opportunityRelevance` (`src/farmbench/engine/profit-opportunities.ts:566-570`). Enrolled obligations reach observation via `landEnterpriseAlerts` (`src/farmbench/engine/observe-views.ts:1772`).

**Still-open / partial (CL-04).** The `land_enterprise` lever returns 25 only when an enrollment already exists — i.e. it is invisible at the pre-commit moment the agent needs it to compare $65/ac vs foregone crop value. No tool publishes the band, so the opportunity-cost arithmetic remains unavailable through the public surface (CL-01). The one-field opening (CL-07) further limits the comparison.

**Fix.** Give `land_enterprise` a base relevance when plantable fields exist and no enrollment is present, or list it in `PERSONA_CRITICAL_OPPORTUNITY_IDS` (`observe.ts:13-26`); pair with the CL-01 band exposure.
