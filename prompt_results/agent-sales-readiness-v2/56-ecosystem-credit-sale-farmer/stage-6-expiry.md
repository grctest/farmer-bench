# Stage 6 — Expiry

The agent needs stale records to actually leave the books with an economic effect, not just flip a status with a notice. **Both night hooks now settle expired verified credits from the engine quote; records are re-statused rather than physically deleted.**

## What works

- `expireEcosystemRecordsForState` (`src/farmbench/engine/ecosystem-markets.ts:471-548`) calls `expireEcosystemRecords` (`:443-463`, driven by `ecosystemRecordExpired` at `:428-440`), then pays any record that transitioned from `verified` to `expired` and was not already settled (`:486-521`), posting cash/other_income and writing `finance.cashCents` from the ledger (`:497-532`).
- The hook is live every night: `sweepComplianceFilings` (`src/farmbench/engine/compliance.ts:245-253`) ← `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:89-100`) ← `finance-system.ts:137`. [[lat.md/simulation#Simulation core#Tick ordering]]
- A second, independent paying expiry branch exists in `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:237-289`) ← `finance-system.ts:113`, using the engine price rather than the stored quote. Both branches use the shared `note: 'credits settled'` marker.
- Unsettled expiries still emit `ECOSYSTEM_RECORD_EXPIRED` notices (`ecosystem-markets.ts:534-546`; `financial-lifecycle.ts:292-300`) with deduplicated notice ids.

## What is broken or missing for an AI agent

- **Records are not removed.** The stage asks whether stale records are "actually removed"; the state-backed hook rewrites `status` to `expired` but keeps the record in `state.ecosystemMarkets.records` (`ecosystem-markets.ts:448-462,533`). The read tool will keep listing expired rows with `navCents: 0` because `ecosystemNavCents` returns 0 for non-verified records (`:566`). This is acceptable accounting retention but should be explicit to an agent reconciling record counts.
- **F-01 — in a season, expiry is only reachable on the one-season contract.** Catalog rows are 3/5/5 years (`programs.json:10,28,46`) and `endsYearIndex` is `yearIndex + contract_years` (`ecosystem-markets.ts:141-160`); the season tool that sets 1 year is schema-blocked (stage 4), so the default agent cannot observe an in-season expiry at all.
- **`settlementQuoteCents` dependency:** the compliance-sweep payment is `Math.max(0, record.settlementQuoteCents ?? 0)` (`ecosystem-markets.ts:495`). A verified record created by a path that omits that field would silently pay zero in this hook even though the finance hook would pay the engine price; today both live verification paths set it (`:273-276,320-323`), so this is a latent fragility rather than a live mispayment.

## How to fix

1. Fix the season-enrollment schema (F-01) so a 1-year record can reach term; add a seeded assertion that a record transitions `verified → expired` with a cash delta inside 365 days.
2. Make the compliance sweep fall back to `ecosystemCreditPaymentCents(program, creditsIssued)` when `settlementQuoteCents` is absent, so the two auto hooks cannot disagree.
3. Document (and expose as a `status` filter) that expired records are retained for audit rather than deleted.

## Evidence

Source-verified: `ecosystem-markets.ts:428-463,471-548`; `compliance.ts:245-253`; `lending-night.ts:89-100`; `finance-system.ts:113,137`; `financial-lifecycle.ts:237-300`; `programs.json:10,28,46`. [[lat.md/simulation#Simulation core#Tick ordering]] No fixed-seed probe result is available (F-09).
