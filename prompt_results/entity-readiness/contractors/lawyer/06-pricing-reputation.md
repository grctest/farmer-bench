# Stage 6 — Pricing and reputation

**Stage verdict: Pass** for the catalog price, caller non-adjustability, accuracy/bias application, no-conflict posture and single fee debit. Cancellation edge cases are scored under stage 8 (**LAW-14**).

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | The lawyer-specific fee multiplier is 1: only the vet's persisted standing prices its booking | source-verified | consultation.ts:463-474 |
| 2 | The fee is exactly `SPECIALISTS.lawyer.costCents` = 30,000¢, posted once as `professional_fees` debit / `cash` credit | source-verified | consultation.ts:69-76, 523-539; `ledger.ts:117, 150-266` |
| 3 | Cash is re-derived from the ledger after the posting, not caller data | source-verified | consultation.ts:540-547; `ledger.ts#accountBalanceCents` :418-435 |
| 4 | A caller cannot adjust fee, lag, accuracy or bias through the tool: the schema is closed and has no such properties; the handler reads none of them | source-verified | registry/consultation.ts:67-163; consultation.ts:367-586 (no cost/lag/accuracy reads) |
| 5 | Accuracy and bias are applied to the reply: `skill = accuracy * briefQuality`, `confidence = skill − bias + (draw−0.5)*0.2` | source-verified | consultation.ts:621-631 |
| 6 | The no-conflict flag is honest at the data level: `conflict:false` for the lawyer, persisted as `conflictOfInterest`, and no `conflictNoted` is written | source-verified | consultation.ts:69-76, 227, 518, 705 |
| 7 | There is no lawyer counterparty record or lawyer-owned asset that the lawyer could be selling; the flag cannot be contradicted by state | source-verified | `reputation.ts#COUNTERPARTY` :16-40 (no lawyer); no lawyer entity elsewhere |
| 8 | A refund before arrival posts the exact reverse entry; a forfeiture reclassifies the expense to `losses` without touching cash | source-verified | consultation.ts:1541-1578 |
| 9 | Both cancel postings are balanced, and a second cancel on the same id cannot refund twice (record removed; `NOT_FOUND`) | source-verified | consultation.ts:1529-1645; ledger.ts:175-191, 438-477 |
| 10 | The fee is flat regardless of brief quality, verdict or advice value | source-verified | consultation.ts:471-474, 497 |
| 11 | Booking/reply/cancel do not move lawyer standing because no lawyer counterparty exists (see stage 11) | source-verified | consultation.ts:548-580, 765-786, 1605-1639 (only vet/agronomist/nutritionist) |

## Full trace

```
request → feeMultiplier = 1 (lawyer)                         (consultation.ts:465-470)
        → feeCents = max(1, round(30000 * 1)) = 30000        (:471-474)
        → cash check                                          (:475-477)
        → postLedgerEntry:
             professional_fees debit 30000
             cash               credit 30000                   (:523-539)
        → finance.cashCents = accountBalanceCents(ledger,'cash') (:540-547)
reply   → confidence/suggestion from 0.84 accuracy, 0.03 bias (:621-641)
cancel  → before arrival: professional_fees credit / cash debit   (:1546-1564)
        → on/after arrival: losses debit / professional_fees credit (:1565-1576)
```

## Gate assessment

| Gate | Result |
|---|---|
| Executed | Pass. |
| Effective | Pass for the catalog price and the quality model. |
| Observable | Pass — `costCents` is returned by request and status; `confidence`/`suggestion` by status and alerts. |
| Settled | Pass (stage 10). |
| Economical | Fail at the entity level (stage 12): a flat 30,000¢ fee buys no modelled upside. |

## Findings

- **LAW-14 (Medium)** — cancel on the arrival day forfeits the fee and discards a pending reply; the refund is derived from the record rather than the ledger.
- **LAW-08 (High)** — flat fee with no contract binding and no positive outcome.
