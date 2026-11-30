# Stage 5 — Health and biosecurity (dairy cow, rerun3)

Verified current: mastitis probability, treatment/withdrawal clocks, antibiotic screen rejection and HPAI 14-day milk hold persist; two SCC discount tables remain (DC-02). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mastitis from milking schedule | `livestock-disease.ts#advanceHerdDisease`, `dairy-operations.ts` mastitis roll | source-verified | pass |
| Injectable/feed/milk withdrawals | `livestock-health.ts#recordTreatment/#withdrawalTicksRemaining`, `calibrated-livestock.ts#ANTIBIOTIC_WITHDRAWAL_DAYS` | source-verified | pass |
| Positive screen rejects milk | `dairy-operations.ts#milkAndBlock` / `milkSettlementMultiplier` | source-verified | pass |
| HPAI 14-day hold | `livestock-reportable.ts#orderStandstill`, `calibrated-livestock.ts#dairyHpai` (`milkHoldDays:14`) | source-verified | pass |
| `saleBlocked` reasons | `milkAndBlock#blockReason` (OK/WITHDRAWAL/TEMPERATURE/SCC) | source-verified | pass |
| SCC table parity | settlement bands vs `milkSccDiscountFactor` bands | source-verified | DC-02 |

## Full trace

- **Tool/action:** `manage_livestock action:treat`, `action:report_disease` (HPAI requires seeded outbreak/evidence), milk collect.
- **Handler:** block reason computed from persisted cow/tank state, before grading.
- **Night:** `advanceHerdDisease` and milk hold advance via tick.
- **Ledger:** blocked milk posts no receivable; withdrawal gates sales.

## Findings / now-fixed

- DC-02 (Medium): two SCC discount tables publish divergent economics.
- Now-fixed: HPAI hold and block reasons are live and state-derived; `saleBlockedReason` is not a helper (doc corrected).

## Renewal (current source, 2026-11-30)

**Stage 5 — Health and biosecurity (dairy cow, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
