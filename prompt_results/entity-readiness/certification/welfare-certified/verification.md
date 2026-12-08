# Verification - welfare certified

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, catalog JSON):

- Catalog row: 0 years, 8% premium, 1,500c/acre, 1 record, 20% audit, 6 crop ids.
- Shared pipeline verified in the organic audit (status, records-complete gate, audit draw, suspend/reinstate, sale resolution by crop and outlet).
- `recordWelfareReputation` is reported live from the processing sale path by the prompt's resolved notes; `src/farmbench/engine/reputation.ts` exists.

## Not verified

- Whether livestock product sales reach `resolveCertificationSale` with a `cropId` that matches this certification (WF-F01).
- Any runtime outcome or profitability (no probe).

## Enhancement pass

Re-verified from current source (no runtime probe; no `bun test`, harness, model provider or lat CLI was run). Fixed setup if runtime were mentioned: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - runtime not re-probed.

What was re-verified:

- Catalog row unchanged: 0 transition years, 8% premium, 1,500c/acre, 1 record, 20% audit, 6 crop ids (`src/farmbench/catalog/data/certifications/certifications.json:62-74`).
- The prompt's remaining caveat CER-09 ("`transition_years:1` makes the 8% premium unreachable in a fresh run") is **stale against current source**: the catalog row has `transition_years: 0` (`certifications.json:66`), `certificationUnreachableThisRun` is false, and `createCertificationApplication` stamps status `certified` when transition days are 0 (`src/farmbench/engine/certifications.ts:793-809`).
- WF-F01 is now settled: `src/farmbench/tools/livestock/registry-livestock-sales.ts:800-808` passes `cropId: productId` (a livestock product), `certificationCoversCrop` is literal list membership (`src/farmbench/engine/certifications.ts:184-191`), and welfare `crop_ids` are feed crops (`certifications.json:71`). The premium is therefore unreachable on livestock products and paid only on the six feed crops. Enrolment is also crop-keyed through `hasCommodity` (`certifications.ts:383-392, 446-451`).
- Welfare practice gate: `certificationPracticeReady` requires herds and `farmMeetsWelfareStandard` (`src/farmbench/engine/certifications.ts:393-401`; `src/farmbench/engine/livestock-welfare.ts:286-288`).
- `recordWelfareReputation` has a live caller in `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1790-1798`; definition `src/farmbench/engine/reputation.ts:403-417`). The prompt's CER-10 "resolved" note reproduces.
- Premium proration: `certificationPremiumPct` (`src/farmbench/engine/certifications.ts:258-262`) and `resolveCertificationSale` (`:1007-1011, 1041-1056`); all six outlet callers pass sale quantity (see README NEW-01).

What could not be verified:

- Any runtime outcome, audit frequency or profitability (no probe).
- Economic viability: WF-F01 and NEW-01 arithmetic make the premium economics doubtful; only a fixed-seed run can settle annual P&L.

Search queries used (grep/read only): `recordWelfareReputation`, `farmMeetsWelfareStandard`, `resolveCertificationSale(`, `prorat|enrolled acres|saleUnits`, `certificationPremiumPct|certificationOutcome\.premiumPct|prorationBasis`, plus direct reads of `engine/certifications.ts`, `catalog/data/certifications/certifications.json`, `tools/livestock/registry-livestock-sales.ts`, `tools/registry/markets.ts`, `engine/reputation.ts`, `engine/livestock-welfare.ts`, `lat.md/compliance-trade.md`.

Evidence-class summary: all enhancement claims are **source-verified** (file:line above) or arithmetic from source with the assumption stated; none is runtime-probed or committed-artifact.

Note: this directory has no `findings-and-fixes.md` (the same two files exist in the pre-enhancement backup), and the brief forbids creating files, so dispositions are recorded here and in `README.md`.

Dispositions:

| Finding | Disposition | Evidence |
|---|---|---|
| WF-F01 | Corrected (Medium -> High; unverified -> source-verified) | `registry-livestock-sales.ts:800-808`; `certifications.ts:184-191`; `certifications.json:71` |
| NEW-01 premium proration | New (High) | `certifications.ts:258-262, 1007-1011`; outlet callers |
