# Stage 7: Credit access — lender-covenant collateral farmer

## Stage verdict

Not verifiable (source-only); technical support partial.

## Scope

Applications, scheduled disbursements, term loans, operating line, interest, waiver/default fees, cash, debt, receivables and NAV across clean, breached and denied-credit seasons.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No profit tool; terminal scoring only | source-verified |
| Dispatcher validation | No persona run executed | source-verified |
| Engine mutation | `settleDueCreditDisbursements` posts cash/debt once per due item; covenant fees post once per night | source-verified |
| Scheduler / Night caller | `finance/lending-night.ts` interest, covenants, rollover, disbursements | source-verified |
| Persisted state / invariants | `assertStateInvariants`, `assertNavBreakdownReconciles` | source-verified |
| Observation / alert | Lender status and obligations disclose access and deadlines | source-verified |
| Ledger / NAV / scoring | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `#assertNavBreakdownReconciles` | source-verified |

## Positive path (source-derived, not probed)

Keeping covenants and packages clean preserves the operating line and avoids waiver/spread fees, improving cash and NAV.

## Negative / guard path (source-derived)

Breach or denial raises costs and tightens credit; M-43-1 understates the borrowing base regardless of real eligible assets.

## Exact source citations

- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#assertNavBreakdownReconciles`
- `docs/reference/scripted-year-baseline.json` — **committed-artifact**, scripted driver only

## Evidence labels

**source-verified** and **committed-artifact**; no **runtime-probed** result. Economics **not verifiable**.

## Stage-specific findings

- **E-43-1 (economic, not verifiable):** no seed/ruleset/opening scenario executed; persona profitability and the clean/breach/denied comparison remain unmeasured.
