# Stage 10 — Settlement, ledger and NAV

**Stage verdict: Pass** for the 30,000¢ debit, its NAV effect and its persistence. Two caveats are carried: the refund trusts the consultation record rather than the ledger posting (**LAW-14**), and retention pruning can remove the record behind a previously filed document key (**LAW-13**).

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | The fee posts exactly once per accepted request: one balanced posting, `professional_fees` debit / `cash` credit | source-verified | consultation.ts:523-539; ledger.ts:150-266 |
| 2 | `cash` is an asset account and `professional_fees` an expense account | source-verified | ledger.ts:64-119 (`cash` :65, `professional_fees` :117) |
| 3 | Cash is updated from the ledger in the same returned state as the posting | source-verified | consultation.ts:540-547; ledger.ts:418-435 |
| 4 | NAV prices cash from `state.finance.cashCents`, so the 30,000¢ fee reduces NAV in the same tick | source-verified | scoring.ts:839; `#scoreFarmRun` :1291-1367 |
| 5 | `scoreFarmRun` has no separate consultation asset/liability bucket; the fee is fully reflected through cash | source-verified | scoring.ts:1291-1367, 838-900 |
| 6 | `advanceConsultationNight` posts nothing: it only updates records/notices | source-verified | consultation.ts:593-788 |
| 7 | No second path recharges a consultation: only `requestConsultation` posts the fee; `resolveSecondOpinion` and `apply_advice` are free | source-verified | consultation.ts:367-586, 1084-1177; registry/consultation.ts:316-351 |
| 8 | Refund reverses the exact posting; forfeiture reclassifies the expense to `losses` without changing cash | source-verified | consultation.ts:1546-1577 |
| 9 | The fee posting has no ledger `onceKey`; idempotency rests on the retained consultation record | source-verified | consultation.ts:523-539 (no onceKey argument); ledger.ts:169-174 |
| 10 | The consultation seam is persisted across ticks and the year boundary; nothing resets it | source-verified | consultation.ts:268-320; persisted-json.ts:139-140 |
| 11 | After a tool mutation the dispatcher runs `assertStateInvariants` (which includes `assertConsultationState`) before committing | source-verified | dispatcher.ts:1618-1640; invariants.ts:198; invariants-extra.ts:1565-1648 |

## Full trace

```
Request:
  postLedgerEntry(ledger, clock,
    'Consultation: Lawyer',
    [professional_fees debit 30000, cash credit 30000])         (consultation.ts:523-539)
  finance.cashCents = accountBalanceCents(ledger,'cash')         (:540-547)
  → NAV(cash) drops 30000 in the same state                      (scoring.ts:839)
Night:
  no ledger change                                               (consultation.ts:593-788)
Cancel before arrival:
  [professional_fees credit, cash debit]                         (:1546-1564)
Cancel on/after arrival:
  [losses debit, professional_fees credit]                       (:1565-1576)
```

## Gate assessment

| Gate | Result |
|---|---|
| Settled and durable | Pass — single balanced posting, cash and NAV at the same tick, persisted seam, invariant hub after the mutation. |
| Repeatable | Pass with the caps. |

## Findings

- **LAW-13 (Medium)** — pruning can invalidate a record that backed a filed document key.
- **LAW-14 (Medium)** — refund derives from the record, not the ledger; a record without its charge would mint cash on cancel.
