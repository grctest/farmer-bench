# Finance close

**Audit lens:** night labour finance close farmer  
**Stage verdict:** Works (ordered), docs incomplete  
**Evidence:** source-verified

## What the design promises

`lat.md/finance.md#Night settlement:17-23` says finance composes ordered passes whose order is run identity.

## What I checked against current source

- `createFinanceSystem.run` (`finance-system.ts:117-150`) runs lifecycle→household→insurance/payroll→tax/obligations→transfers/compliance→lending→five tail passes (source-verified).
- Day 365 swaps tax-audit and patronage order (`:115-132`) (source-verified).
- The five tail passes (`:145-149`) are absent from `finance.md`/`finance-night.md` (source-verified).

## Verdict

Works (ordered), docs incomplete.

## Related findings

F3, F4
