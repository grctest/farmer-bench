# Stage 7 - Profit

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** for
plumbing; economic result **not established**.

## Verdict

**Partially functional.** Accurate reporting changes eligibility, spot-check withholding, payment amount and cash through balanced postings, and the whole path survives a year boundary. Whether accurate reporting out-earns sloppy reporting cannot be shown from source, and two caller-controlled shortcuts (documents, base-acre fallback) weaken the link.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | eligibility | - | `fsaEligibilityForState` | - | payment | - | withholding notice | no cash | `programs.ts:1024-1059` | source-verified |
| Effective | spot withholding | - | `acreageSpotCheck` | - | payment | - | `FSA_SPOT_CHECK_CODE` | no cash | `programs.ts:1560-1587` | source-verified |
| Effective | sequestration | - | `fsaNetPaymentCents` | net | payment | - | notice | cash | `calibrated-finance.ts#fsaNetPaymentCents` | source-verified |
| Effective | receivable timing | - | `fsaReceivableValuation` | - | - | - | quote | not in NAV (AC-05) | `programs.ts:429-460` | source-verified |
| Settled | ledger | - | `postLedgerEntry` | balanced | Night | once-key | - | cash | `ledger.ts#postLedgerEntry` | source-verified |
| Settled | NAV | - | `scoreFarmRun` | terminal | season end | dual basis | outcome | holding/forced | `scoring.ts#scoreFarmRun` | source-verified |
| Durable | keys | - | `acreageReportKey` | year-scoped | - | applications | - | - | `programs.ts:936-985` | source-verified |
| Durable | invariants | - | `assertStateInvariants` | validation | every tick | programs seam | - | - | `state/invariants.ts#assertStateInvariants` | source-verified |
| Gates | lien/sale | - | `lienSaleGuard` | - | - | - | - | - | `lender.ts#lienSaleGuard` | source-verified |

## Trace

- Eligibility (election day, report day, base acres, AGI, conservation) zeroes the payment (`programs.ts:1024-1059, 1528-1558`).
- The spot check can withhold on a >5% mismatch (`programs.ts:1560-1587`), and sequestration reduces the gross (`programs.ts:1667-1668`).
- Cash posts once per crop/year with balanced entries and a ledger once-key (`programs.ts:1676-1715`).
- Keys embed the year, so the next crop year starts fresh; `scoreFarmRun` carries terminal cash and assets into both NAV bases.
- A second filing/payment cycle is the same code path on the next year's key.

## Findings

- **AC-11 (Medium, economic).** The reporting gate is partly caller-controlled: documents can be asserted (AC-02) and the spot check can be satisfied by base acres alone (AC-03). Profit from accurate reporting is therefore not established, and a sloppy report can still be paid.
