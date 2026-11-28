# Fixed-seed probe log — fail-fast invariant

```
seed=1; run = createRun({seed:'1'}); session = createSession(run);
session.run.state.finance.cashCents += 1;  // ledger cash unchanged
invokeTool(session,'soil_test',{field_id:fields[0].id})
  -> ok=false, code=VALIDATION_ERROR,
     reason=INVARIANT_VIOLATION,
     message='ledger cash must equal the finance cash balance'
```
