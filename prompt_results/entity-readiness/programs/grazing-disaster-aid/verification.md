# Verification - `grazing_disaster`

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365
days. No dispatcher probe, test run or provider.

## Commands / queries used

`rg` unavailable; the built-in content-search tool plus direct reads were used. Patterns:
`evaluateDisasterAid|recordAidFiling|claim_disaster_aid|file_disaster_aid_documents|get_disaster_aid_status`,
`grantReceiptsNight|grant_payment`,
`disasterRecovery|disaster_recovery|disaster aid|disasterAid` (insurance engine/night),
`FORAGE_DISASTER_EVENTS|DISASTER_AID_POOLS_CENTS`.

Reads: `src/farmbench/engine/disaster-aid.ts` (full),
`src/farmbench/tools/registry/disaster-aid.ts` (full),
`src/farmbench/tools/registry/logistics.ts:2109-2191`,
`src/farmbench/tools/registry/quotes.ts:885-926`,
`src/farmbench/tools/registry/programs.ts:40-163`,
`src/farmbench/engine/finance/transfers-night.ts:215-290`.

## Verified

- Grazing rate and pool are distinct from feed (`disaster-aid.ts:22-40`).
- Event-kind membership and event-day coverage are enforced (`disaster-aid.ts:121-144`).
- Dedupe and once-only Night settlement exist (`disaster-aid.ts:70-78`, `:235-248`;
  `transfers-night.ts:224-287`).
- `apply_grant` refuses grazing aid (`programs.ts:299-315`) - GD-01 resolved.

## Not verified

- Whether a qualifying forage event occurs in a 365-day fixed-seed run (not re-probed).
- Full pool-exhaustion and second-season behaviour.
- Generated provider-schema parity (full check chain not run).

## Evidence-class summary

| Class | Count of material claims |
| --- | --- |
| source-verified | all stage gates and findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
