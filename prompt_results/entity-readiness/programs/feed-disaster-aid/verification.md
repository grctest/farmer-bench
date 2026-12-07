# Verification - `feed_disaster`

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365
days. No dispatcher probe, no test run, no provider.

## Commands / queries used

`rg` is unavailable here; the built-in content-search tool and direct reads were used.
Patterns: `evaluateDisasterAid|recordAidFiling|claim_disaster_aid|file_disaster_aid_documents|get_disaster_aid_status`,
`grantReceiptsNight|grant_payment`, `programStackingAllowed|programStackingConflict`,
`DISASTER_AID_RATES_CENTS|DISASTER_AID_POOLS_CENTS`.

Reads: `src/farmbench/engine/disaster-aid.ts` (full),
`src/farmbench/tools/registry/disaster-aid.ts` (full),
`src/farmbench/tools/registry/quotes.ts:885-926`,
`src/farmbench/tools/registry/logistics.ts:2109-2191`,
`src/farmbench/tools/registry/programs.ts:40-163,260-560`,
`src/farmbench/engine/finance/transfers-night.ts:215-290`,
`src/farmbench/engine/non-crop-insurance.ts:103-117`.

## Verified

- Event linkage, 30-day notice, document ids, acre cap and pool cap are on the claim
  path (`disaster-aid.ts:355-511`).
- `apply_grant` explicitly refuses feed/grazing aid (`programs.ts:299-315`) - FD-01 from
  the prior audit is resolved in current source.
- Dedupe via `disasterAidDedupeKey` returns `ALREADY_FILED` (`disaster-aid.ts:235-248`).
- Night settlement pays the scheduled grant once (`transfers-night.ts:224-287`).

## Not verified

- Whether a fixed-seed run produces an eligible event within 365 days (runtime not
  re-probed).
- Whether the generated provider schema admits every claim argument (full check chain
  not run).
- Actual pool exhaustion behaviour over a season.

## Evidence-class summary

| Class | Count of material claims |
| --- | --- |
| source-verified | all stage gates and findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
