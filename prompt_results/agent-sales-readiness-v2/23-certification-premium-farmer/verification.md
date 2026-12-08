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

## Enhancement pass

Re-verified this pass against current source (no bun test, harness, dispatcher probe or lat
CLI):

- `apply_certification` tool and engine call (`registry/certification.ts:80-239`) - reproduced,
  including the fee posting and persisted application.
- `certificationPremiumPct` (`certifications.ts:223-266`) and its two calls inside
  `resolveCertificationSale` (`:1026`, `:1041`) - reproduced.
- `resolveCertificationSale` (`certifications.ts:965-1129`) is called from six outlets:
  `registry-livestock-sales.ts:800`, `market-channels.ts:1082`, `markets.ts:785`,
  `markets-tool-sell-spot.ts:388`, `markets-specialty.ts:1756`, `logistics.ts:1812`. The
  original "five" omitted the forage sale; the premium is multiplied into five outlet prices
  (the four listed plus `markets.ts:798`).
- Effective status (`certifications.ts:68-95`, `:104-130`) vs the stored-label quote gate
  (`quotes.ts:322-328`) - reproduced (F23-1).
- `createCertificationApplication` zero-transition path (`certifications.ts:778-815`) and
  `suspendCertification` (`:856-878`) - reproduced (F23-2, F23-3).
- Audit loop (`certifications.ts:1060-1094`): audit only runs for incomplete records, premium
  forced to zero on a caught fraud, fine settled at `:1111-1117` - reproduced.
- Catalog read this pass: `catalog/data/certifications/certifications.json` contains
  `organic_transitional` (`:33-60`), so `certificationsWithTransitional` is currently a no-op
  and the one-outlet-only use of it (NEW-01) is latent, not live.

What could not be re-verified: the realised seed-1 premium across a full year (no dispatcher
probe authorized). Runtime remains **not re-probed** (fixed setup would be seed 42, standard
diversified farm, 365 days).

Queries used in this pass:

- `rg 'certificationPremiumPct|resolveCertificationSale|createCertificationApplication|ORGANIC_TRANSITIONAL_DEFINITION' src/farmbench`
- `rg 'get_certifications' src/farmbench/tools/registry/certification.ts`
- `rg 'organic_transitional|transition_years' src/farmbench/catalog/data/certifications/certifications.json`

Evidence-class summary for the pass: source-verified - all dispositions; committed-artifact -
catalog certification rows; runtime-probed - none; historical - none.
