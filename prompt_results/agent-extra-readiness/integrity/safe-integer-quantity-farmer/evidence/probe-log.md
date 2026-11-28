# Fixed-seed probe log — safe-integer quantity

```
lotQuantityKg('cwt','corn',1)      -> 45.359237       (Number.isSafeInteger = false)
lotQuantityKg('t','corn',1)        -> 907.18474       (Number.isSafeInteger = false)
assertStateInvariants(state with inventory.L-001.quantity = 1000.5)
  -> throws: state contains a negative or unsafe quantity
seed=1 tool commit with corrupted state -> VALIDATION_ERROR / INVARIANT_VIOLATION
```
