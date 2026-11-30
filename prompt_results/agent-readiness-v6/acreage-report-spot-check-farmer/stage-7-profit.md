# Stage 7: profit (acreage-report spot-check, v6 re-run)

**Verdict:** Not verifiable. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Settled | `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun` | `engine/ledger.ts`, `engine/scoring.ts` | program cash/receivables, dual-basis NAV | source-verified |
| Durable | `assertStateInvariants` | `engine/state/invariants.ts:115` | **no `assertProgramsState`** | A-02 |
| Recoverable | second filing/payment cycle | year-indexed application/payment keys | structurally reachable | source-verified |
| Counterfactual | `v6-filing-accuracy-farmer` | `runner/lifecycle-drivers-environmental.ts:1668-1676` | harness proxy | committed-artifact |

## Trace

Eligibility, spot-check withholding, sequestration, receivable timing, ledger balances and dual-basis NAV are live; program keys and receivables are year-indexed so a second filing/payment cycle is structurally reachable. The invariant hub does NOT include a program validator (A-02), so a corrupt or duplicate application key can reach Night settlement without a phase-boundary failure. A accurate-versus-sloppy comparison under one fixed seed was not executed, and the filing edge is priced only by a proxy lens. Economic viability is **not verifiable**; the reference driver's unprofitability (`README.md:3`) is whole-farm evidence, not a persona A/B.

Finding links: [A-02](../findings-and-fixes.md#a-02--program-applications-filings-and-receivables-are-not-covered-by-the-invariant-hub).

## Renewal (current source)

Renewed 2026-11-30: not verifiable — no persona-pure fixed-seed A/B; economics reported separately. Current symbols: `FSA_ENROLMENT_DEADLINE_DAY`, `fsaSignupOpen`, `fsaElectionDayFor`, `fsaPaymentReadout#acreageSpotCheck`, `programDocumentClosure`, `programStackingConflict`, `fsaReceivableValuation`. Historical stage analysis above is retained.
