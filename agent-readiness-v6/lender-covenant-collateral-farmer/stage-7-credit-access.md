# Stage 7 — Credit access

## Stage verdict

Not verifiable. Applications, disbursements, term loans, operating line, interest and fees reconcile through ledger and scoring in current source, but no runtime run establishes clean/breached/denied outcomes, and scoring is explicitly lien-agnostic.

## Scope

Reconcile applications, scheduled disbursements, term loans, operating line, interest, waiver/default fees, cash, debt, receivables and NAV across clean, breached and denied-credit seasons.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `financeToolEntries`, `financeCreditToolEntries`. | source-verified |
| Provider schema / fallback / aliases | Finance schemas via fallback keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Finance/credit invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`; `src/farmbench/engine/credit.ts#creditDecision`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`. | source-verified |
| Scheduler / Night caller | Lending-night passes. | source-verified |
| Persisted state / invariants | Debt, receivables, cash, liens; `assertNavBreakdownReconciles`, `assertStateInvariants`. | source-verified |
| Observation | Lender status / deadlines. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` — line 14 documents liens as intentionally agnostic (LC-16). | source-verified |

## Positive path

A bankable season keeps the line open, posts interest/fees once, settles disbursements and grows NAV; a breached season applies waiver fees and a rate step-up.

## Negative / guard path

A denied-credit season uses the recorded denial to reach government-direct credit; pledged assets do not change NAV treatment. No runtime comparison executed.

## Evidence labels

Committed artifacts report seed 1 unprofitable with flagged seeds verified bidirectionally; no bankability-specific NAV reward (committed-artifact / historical).

## Citations

`src/farmbench/engine/finance.ts#settleDueCreditDisbursements`; `src/farmbench/engine/credit.ts#creditDecision`; `src/farmbench/engine/scoring.ts#scoreFarmRun` (:14); `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Stage findings

- **LC-16 — Low — still-open:** scoring keeps liens/collateral agnostic (product decision); not runtime-verifiable.
- **LC-8 — High (design) — not verifiable:** no runtime proof of persona profitability.
