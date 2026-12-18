# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict: Partial.** Refund, forfeiture, resolved-refusal and unknown-id refusal are all defined and non-destructive, but a cancel on the arrival day forfeits 30,000¢ and silently discards a reply that Night would have delivered, and the tool result reports only `refundCents: 0` without the forfeited amount.

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | Cancel before arrival refunds the full fee: `professional_fees` credit / `cash` debit | source-verified | consultation.ts:1541-1564 |
| 2 | Cancel on or after the arrival day (even unresolved) forfeits the fee: `losses` debit / `professional_fees` credit, record removed | source-verified | consultation.ts:1541-1583 |
| 3 | A resolved reply cannot be cancelled (`PRECONDITION_FAILED`, state returned unchanged) | source-verified | consultation.ts:1538-1540 |
| 4 | An unknown id is `NOT_FOUND` with unchanged state | source-verified | consultation.ts:1534-1537 |
| 5 | The cancellation notice states refund vs forfeiture and the amount | source-verified | consultation.ts:1593-1603 |
| 6 | The tool result exposes only `refundCents` (0 on forfeiture); no `forfeitedCents` or reason | source-verified | registry/consultation.ts:295-315 |
| 7 | Refund is derived from `record.costCents`, not from the posted ledger entry | source-verified | consultation.ts:1543-1544 |
| 8 | No automatic refund or fee reversal exists when a run terminates with a pending request | source-verified | no terminal hook reads consultations; `finance-system.ts:184` is the only Night caller |
| 9 | Rejection codes are specific and registered: `UNKNOWN_SPECIALIST`, `VALIDATION_ERROR`, `DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`→`INSUFFICIENT_CASH` | source-verified | consultation.ts:375-477; `tool-codes.ts:67, 213, 263, 453, 530`; `canonicalToolCode` :980-984 |
| 10 | Every rejection returns the original state (no partial mutation) | source-verified | all `return { ok:false, state, ... }` branches consultation.ts:375-502 |
| 11 | The fee is posted before the reply exists; a run that ends (or a request cancelled) between booking and delivery keeps the expense | source-verified | consultation.ts:523-547, 1529-1645 |

## Full trace

```
cancel {id}
 → record = requests.find(id)            NOT_FOUND if absent          (consultation.ts:1534-1537)
 → suggestion defined?                  PRECONDITION_FAILED           (:1538-1540)
 → now >= arrival ?  refundable = false : true                       (:1541-1543)
 → ledger = refundable ? (prof_fees credit, cash debit)
                       : (losses debit, prof_fees credit)             (:1546-1577)
 → remove record, update cash from ledger, append notice              (:1579-1604)
 → reputation reversal only for vet/agronomist/nutritionist           (:1605-1639)
```

Failure modes:

- **Insufficient cash** — refused before any record or posting (`:475-477`), code normalised to `INSUFFICIENT_CASH`.
- **Duplicate** — refused before the fee by `requestKey` or identical brief (`:417-448`).
- **Cap** — refused before the fee (`:449-462, 499-502`).
- **Arrival beyond horizon** — refused before the fee (`:482-494`).
- **Cancel after arrival** — fee forfeited; notice explains, result does not.

## Gate assessment

| Gate | Result |
|---|---|
| Executed | Pass — all branches return a typed result. |
| Observable | Partial — forfeiture is in a notice, not the tool result. |
| Recoverable | Partial — a forfeited request is gone; no reply and no refund. |
| Settled | Pass — postings are balanced; second cancel cannot double-refund. |

## Findings

- **LAW-14 (Medium)**.
- **LAW-15 (Medium)**.

Note: the prompt's residual note groups "silent forfeiture on cancellation" under LAW-06. This report keeps **LAW-06** for the un-gated-outlet half and records the forfeiture half as **LAW-14** so each has one exact fix and one pair of regressions.
