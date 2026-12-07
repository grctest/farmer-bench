# Verification - 56 ecosystem-credit-sale farmer

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime behaviour: **not re-probed**.

## What was verified (source-verified)

- Verification authority chain: `src/farmbench/engine/ecosystem-markets.ts:368-578`.
- Manual settlement tool: `src/farmbench/tools/registry/advanced-systems.ts:1787-1868`.
- Verify tool: `src/farmbench/tools/registry/advanced-systems.ts:1705-1785`.
- Auto path A: `src/farmbench/engine/ecosystem-markets.ts:666-758`, called from `src/farmbench/engine/compliance.ts:321`.
- Auto path B: `src/farmbench/engine/financial-lifecycle.ts:242-325`.
- Clawback tool and standing: `src/farmbench/tools/registry/programs.ts:1177-1269`; `src/farmbench/engine/ecosystem-markets.ts:784-823`.
- NAV bucket: `src/farmbench/engine/scoring.ts:151-172, 814-815, 843, 1135`.
- Observation slice: `src/farmbench/engine/observe-views.ts:1280-1298`.
- Design intent: `lat.md/marketing-channels.md`, `lat.md/environmental-systems.md`, `lat.md/community-welfare.md`, `lat.md/scoring.md`.

## What could not be verified

- Actual cash/NAV trajectory over a season (no harness run).
- Whether both auto paths can observe the same record in one Night in a given ruleset (no dispatcher probe); dedupe was verified by code reading.

## Queries used

- `rg "verifyEcosystemCredits|ecosystemCreditPaymentCents|ecosystemNavCents|ecosystemCreditsNavCents|ecosystemPermanenceClawback|expireEcosystemRecords|expireEcosystemRecordsForState|cancelEcosystemEnrollmentRecord|ecosystemCreditUnits" src/farmbench`
- `rg "expireEcosystemRecordsForState" src/farmbench/engine/compliance.ts`
- `rg "ecosystemCreditsNavCents" src/farmbench/engine/scoring.ts`

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
