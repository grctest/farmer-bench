# Fixed-seed probe log — at-most-once settlement

```
seed=1; synthetic expired verified record with catalog program 'eco-carbon-cover',
creditsIssued=100, settlementQuoteCents=123456:

expireEcosystemRecordsForState(state)  -> 1 new ledger posting, cash +123456,
                                          note='credits settled'
expireEcosystemRecordsForState(result) -> 0 new postings, cash delta 0
advanceFinancialLifecycles(fresh copy) -> 1 new posting, settledEcosystemIds=[record]
```
