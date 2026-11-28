# Fixed-seed probe log — ledger-cash reconciliation

```
seed=1; cashCents = ledgerCash + 1; invokeTool(session,'soil_test',{field_id})
  -> ok=false, code=VALIDATION_ERROR, reason=INVARIANT_VIOLATION,
     message='ledger cash must equal the finance cash balance'
seed=1; normal soil_test fee posting -> ledger cash == finance.cashCents (OK)
```
