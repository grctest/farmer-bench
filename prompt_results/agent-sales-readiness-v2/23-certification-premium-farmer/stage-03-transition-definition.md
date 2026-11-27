# Stage 3: Transition definition

**Auditor question.** Check ORGANIC_TRANSITIONAL_DEFINITION; is transitional status honoured by the sale path?

## Design claim

A one-season transitional profile must be reachable inside 365 days.

## Source-verified evidence

`engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` (`:29-38`): `transition_years:0`, `premium_pct:9`, `audit_probability_pct:35`, `fee_cents_per_acre:1500`, `annual_record_requirement:2`, `crop_ids:['*']`. Because transition years are zero, `createCertificationApplication` marks it `certified` immediately. `activeCertifications` and `certificationCoversCrop` are consulted by `certificationPremiumPct` (`:223`) and by `resolveCertificationSale` (`:884-930`), so the profile is honoured at settlement.

## Runtime / artifact evidence

Pure-helper probe confirmed the definition object fields by source; no seed-1 certified sale was dispatcher-observed.

## Verdict

**WORKS — the reachable profile is honoured rather than left dead.**

## Fix

None.

