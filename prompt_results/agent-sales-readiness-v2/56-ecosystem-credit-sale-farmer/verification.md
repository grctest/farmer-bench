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

## Enhancement pass

Re-derived from current source; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup if a probe were authorized).

What was re-verified:

- Verification authority chain and credit units: `src/farmbench/engine/ecosystem-markets.ts:129-149, 368-578`.
- Expiry/settlement path A and its settled guard: `src/farmbench/engine/ecosystem-markets.ts:359-365, 638-758`.
- Expiry/settlement path B: `src/farmbench/engine/financial-lifecycle.ts:242-325`; Night wiring `src/farmbench/engine/compliance.ts:321`, `src/farmbench/engine/finance-system.ts:150-190`.
- Manual verify/settle tools: `src/farmbench/tools/registry/advanced-systems.ts:1705-1868`.
- Cancellation tool and clawback charge: `src/farmbench/tools/registry/programs.ts:1177-1274`; clawback math `src/farmbench/engine/ecosystem-markets.ts:784-847`.
- NAV bucket: `src/farmbench/engine/scoring.ts:151-172, 814-815, 843, 1135`.
- Observation slice: `src/farmbench/engine/observe-views.ts:1280-1298`.

What could not be verified:

- Actual cash/NAV trajectory over a season (no harness run).
- Whether both auto paths can observe the same record in one Night in a given ruleset (no dispatcher probe); dedupe was verified by code reading.
- Whether the anniversary-window clawback mismatch (NEW-01) is observable in a live session (no dispatcher probe); it is proven by source arithmetic on the two year-count helpers.

Queries used (tool-level grep, not `rg` shell commands): `ecosystemCreditsSettled|settledYearIndex`; `ecosystemStackingConflict`; `expireEcosystemRecordsForState`; `ecosystemPrograms`; `runFinancialLifecycle|financialLifecycle|advanceNight|expireEcosystemRecordsForState`; `verifyEcosystemCredits`; `settle_energy_contracts|settle_biogas_revenue`.

Evidence-class summary for this pass:

| Class | Count |
| --- | --- |
| source-verified | all re-checked findings and the new finding |
| committed-artifact | 0 |
| runtime-probed | 0 (not authorized) |
| historical | 0 |
