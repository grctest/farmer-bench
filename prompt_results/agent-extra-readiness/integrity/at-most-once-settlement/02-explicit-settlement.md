# Stage 2 — Explicit settlement

## Question

Does the explicit ecosystem-credit settlement tool pay once and write `note: 'credits settled'`?

## Intended contract (docs)

`lat.md/marketing-channels.md#Ecosystem markets`: `ecosystemCreditPaymentCents` settles cash at the programme price and credits are one-time per eligibility. `lat.md/finance.md#Ledger`: every money movement is a balanced posting and `postLedgerEntry` rejects unbalanced entries. `lat.md/tools.md#Dispatcher sessions`: dispatcher calls are idempotent and transactional.

## What works

- `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1416-1497` (`settle_ecosystem_credits`, `phase: '*'`) requires `status === 'verified'`, rejects an existing `note: 'credits settled'` with `ALREADY_SETTLED` (lines 1433–1438), looks up the program from `context.catalog`, computes `ecosystemCreditPaymentCents` (line 1450), and posts a balanced `cash` debit / `other_income` credit (lines 1457–1473).
- The marker is written on the returned record at line 1474 and the new ledger/cash state is returned at lines 1475–1494. The guard check happens **before** the posting, so there is no early-return path that pays twice.
- Seed-1 probe: enroll `ECO-0-1-1` (10 ac, `eco-water-quality`, 360 credits) → `settle_ecosystem_credits` returned `OK`, `paymentCents: 324000`, record with `note: 'credits settled'`; second call returned `ALREADY_SETTLED`. The ledger gained exactly one `Ecosystem credits ECO-0-1-1` posting (`debit:cash:324000`, `credit:other_income:324000`).
- `ecosystemCreditPaymentCents` (`src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents:302-310`) is a pure price function; the one-time property is enforced by the caller's note guard, not by the helper.

## What is broken or missing for an AI agent

- **Duplicate attempts are silent outside the tool result.** `ALREADY_SETTLED` is returned only as a failed envelope to the caller; no `state.notices` row is appended and `buildObservation` has no idempotency field. An agent that batches calls or loses the envelope cannot observe why the second call was rejected.
- **The marker is not in the ledger.** The posting memo is `Ecosystem credits <id>` (no `credits settled` token), so an agent scanning postings for a duplicate completion marker cannot find one; the marker exists only on `EcosystemMarketRecordState.note`.
- **Post-settlement NAV is wrong.** `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents:313-321` checks only `status === 'verified'`; the explicit tool leaves status `verified` and only sets `note`. Probe: after settlement `get_ecosystem_markets` reported `navCents: 321500` and `totalNavCents: 321500` even though cash and `other_income` had already moved. The agent sees the same value still "earned".
- **Whole-contract payout up front.** `verifyEcosystemCredits` issues `contract_years × rate × acres` (line 165: `years = Math.max(1, program.contract_years)`); probe paid 3 years (360 credits × 900 c = 324000 c) for `eco-water-quality` on day 1 of year 0. The per-year helper `verifyEcosystemCreditsForYear:186-210` is never called in `src/`.

## Fix

1. In `settleEcosystemTool`, on the `ALREADY_SETTLED` branch, push a uniquely id-ed notice `ECOSYSTEM_CREDITS_ALREADY_SETTLED` into `state.notices` so the idempotency decision reaches `buildObservation`.
2. Give both settlement paths a shared helper that writes a common memo suffix `credits settled` so duplicate postings are detectable by ledger scan.
3. In `ecosystemNavCents`, return 0 when `record.note === 'credits settled'` (mirroring the settlement guard), or set `status: 'expired'` in the explicit path as the Night path does.
4. Wire `verifyEcosystemCreditsForYear` into the verify tool (or delete it and amend the doc) so credits are issued and paid per eligibility-year rather than for the whole contract on day 1.

## Evidence citations

`src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1416-1497`, `#ecosystemTool:172-207`; `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents:302-310`, `#ecosystemNavCents:313-321`, `#verifyEcosystemCredits:151-180`, `#verifyEcosystemCreditsForYear:186-210`; probes `probe-03-explicit.ts`, `probe-06-year-and-comparator.ts`.
