# Verification - 23 certification premium

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
No dispatcher probe or live model provider was run; runtime behaviour is **not re-probed**.

## What was verified

- `createCertificationApplication` is exposed via `apply_certification` and mutates state plus
  the ledger (`registry/certification.ts:151-225`).
- `certificationPremiumPct` feeds `resolveCertificationSale` and is multiplied into revenue in
  four sale outlets.
- `resolveCertificationSale` is called by livestock sales, logistics, specialty, market
  channels and spot sales.
- `ORGANIC_TRANSITIONAL_DEFINITION` is honoured by the shared effective-status read.
- A failed audit sets `suspended`, zeroes the premium and records a violation.

## What could not be verified

- The realised seed-1 premium across a full year (no probe authorized).
- Catalog certification rows were not read directly; the runtime definitions come from
  `context.catalog.certifications.certifications`.

## Queries used

- `rg 'certificationPremiumPct|resolveCertificationSale|createCertificationApplication|ORGANIC_TRANSITIONAL_DEFINITION' src/farmbench`
- `rg 'requires_certification|requiresCertification|certification' src/farmbench/tools/registry/market-channels.ts`
- `rg 'requires_certification' src/farmbench/tools/registry/logistics.ts`

## Evidence-class summary

source-verified: all technical claims. committed-artifact: none. runtime-probed: none.
historical: none.
