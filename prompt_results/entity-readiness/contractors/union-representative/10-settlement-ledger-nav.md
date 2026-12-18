# Stage 10 - Settlement, ledger and NAV

**Stage question (section 3.10):** verify `postLedgerEntry` posts the 5,000c debit exactly once, that cash and NAV reflect it at the same tick, and that `scoreFarmRun` accounts for it. Check persistence across the next tick and the year boundary and that no second path recharges the same consultation.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Executed | Exactly one posting per request | One `postLedgerEntry` in the accepted `requestConsultation` branch (`consultation.ts` :523-539); dedupe/caps precede it (:417-462); no other writer of a union fee exists (grep: `professional_fees` writers in `consultation.ts` are the request and the two cancel legs) | source-verified |
| Executed | Balanced double entry | Debit `professional_fees` 5,000 / credit `cash` 5,000; `postLedgerEntry` rejects unbalanced or unknown-account entries (`ledger.ts` :175-191, :664-683) | source-verified |
| Executed | Cash same tick | `finance.cashCents` is recomputed from the same ledger in the returned state (`consultation.ts` :543-547) | source-verified |
| Effective | NAV reflects it | NAV's cash bucket reads `state.finance.cashCents` (`scoring.ts#computeNav` :1032, `#scoreFarmRun` :1291); the expense is also in `profitAndLossCents` (`ledger.ts` :517-528). NAV falls 5,000 at booking. | source-verified |
| Effective | Scored | `scoreFarmRun` compares opening/terminal NAV on both bases; the fee is inside terminal cash, so it is counted once, not as a separate bucket | source-verified |
| Settled | Persists across the next tick | `extendedSystems` and `ledger` are part of `FarmState` persisted by the run store; the Night tick does not rewrite union records (`consultation.ts` :593-788) | source-verified |
| Settled | Year boundary | Records carry `requestedYearIndex`; the annual budget filters on it (`consultationsForYear`, :302-309). Expiry uses absolute days (`info-state.ts` :337-345). No pending union request can cross a year (booking rejects cross-year arrival, :478-494) | source-verified |
| Settled | No second recharge | `advanceConsultationNight`, `resolveSecondOpinion`, `applyNutritionistAdvice` and `cancelConsultation` never debit the union fee again; cancel posts only a credit/forfeiture reclass (`consultation.ts` :1546-1576) | source-verified |
| Observable | Ledger memo | `Consultation: Union representative` on the posting (`consultation.ts` :526) | source-verified |

## Complete trace

- **Public tool:** `consult_union_rep`, `manage_consultation`, `manage_consultation action=cancel`.
- **Handler:** `requestConsultation` (`consultation.ts` :367-586); `cancelConsultation` (:1529-1645).
- **Engine mutation:** `postLedgerEntry` -> `ledger.ts` :150-266; cash (:545).
- **Night caller:** `advanceConsultationNight` (`finance-system.ts` :184) - no money movement.
- **Persisted state/invariants:** ledger journal + account totals; `assertLedgerBalanced` (`ledger.ts` :438-514); cash parity (`invariants.ts` :247-251).
- **Observation/alert:** postings feed the observation's posting slice (`observe.ts#buildObservation`); consultation alerts.
- **Ledger/NAV:** `CHART_OF_ACCOUNTS` `professional_fees` expense (`ledger.ts` :117); `profitAndLossCents` (:517); `scoreFarmRun` (`scoring.ts` :1291).
- **Symbols:** `postLedgerEntry`, `accountBalanceCents`, `assertLedgerBalanced`, `scoreFarmRun`, `computeNav`.

## Reality vs intent

The fee is posted exactly once, balanced, with cash and NAV moving in the same state, and the expense is included in P&L and terminal NAV through cash. Cancellation reverses or reclassifies without minting. No second path recharges a consultation. The only settlement caveat is retention: `pruneResolvedForRetention` can retire a resolved union record while its advice still gates payroll, which removes the block but keeps the fee spent (UR-11) - not a double charge, but a loss of the paid advice's authority.

## Findings

None new at this stage (UR-11 covers retention).

## Stage verdict

**Pass.** Single, balanced, persisted fee settlement with correct NAV and no recharge path.
