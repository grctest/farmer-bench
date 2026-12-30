# 10. Settlement, ledger and NAV

**Stage verdict: PASS (source-verified) — fees, reinstatement fees and fines post once through `postLedgerEntry`; cash and NAV read the same state; scoring counts certification status.**

The per-acre fee, the reinstatement fee and the certification fraud fine all use the balanced ledger authority and update `finance.cashCents` from `accountBalanceCents`. Premiums ride the sale price into the normal sale ledger posting. `computeDetailedNav`/`scoreFarmRun` include a `certificationNavCents` bucket (+fee when certified, −fee when suspended, 0 otherwise).

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Enrolment fee | `marketing` debit / `cash` credit via `postLedgerEntry`; cash refreshed with `accountBalanceCents`; integer safe cents | `registry/certification.ts#apply_certification`; `ledger.ts#postLedgerEntry` | source-verified |
| Reinstatement fee | Same `marketing`/`cash` posting for `fee_cents_per_acre × acres`; cash check first | `registry/compliance.ts#reinstate_certification` | source-verified |
| Fraud fine | `fines` debit, `cash` credit (capped at cash), `accounts_payable` credit for the remainder; violation marked inspected | `certifications.ts#settleCertificationFraudFines` | source-verified |
| Premium settlement | Sale paths multiply the settled per-unit price and post revenue through their normal sale ledger; `settle_elevator` also prints the premium as its own ticket line reconciling to posted cash | sale call sites; `logistics.ts` `settlementTicket` | source-verified |
| Cash/NAV same tick | `finance.cashCents` written by each handler from the ledger; NAV is state-derived so it reflects the new cash and certification status immediately | handlers; `scoring.ts` | source-verified |
| Scoring | `computeDetailedNav` `certificationNavCents`: certified +fee, suspended −fee; added to the asset total (`navAssetTotalCents`) | `src/farmbench/engine/scoring.ts:967-976, 1517` | source-verified |
| Forced liquidation | `FORCED_LIQUIDATION_HAIRCUTS.certification = 0` (fee is not a saleable asset) | `scoring.ts:1216` | source-verified |
| Persistence | Applications live in `extendedSystems.certifications`; premium-unit ledger lives in `programsState.funds`; both validated by the invariant hub | `invariants-extra.ts#assertCertifications`, `#assertProgramsState` | source-verified |
| Tick / year boundary | `runTick` validates after every tick; state is serialized whole, so applications and funds survive | `tick.ts#runTick`; `state/invariants.ts` | source-verified |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | Ledger postings from tools |
| Reachable | PASS | source-verified | Cash check before posting |
| Executed | PASS (source-read) | source-verified | `postLedgerEntry` balance |
| Effective | PASS | source-verified | Cash, NAV and scoring move together |
| Observable | PASS | source-verified | Ledger memos and sale ticket lines |
| Settled/durable | PASS | source-verified | Once-only fees; persisted state |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |
