# Verification - local CSA

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, catalog JSON):

- Catalog row: 0 years, 12% premium, 800c/acre, 1 record, 10% audit, 9 crop ids.
- `resolveCertificationSale` (line 965) filters `local_csa` by `certificationOutletMatches(definition, outletCertification ?? outletRequiresCertification)` (helper at line 512), so the premium is paid only on certification-requiring outlets.
- Shared records gate, audit draw, Night audit, suspend/reinstate pipeline.

## Not verified

- Any runtime outcome or profitability (no probe).
