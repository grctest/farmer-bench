# Path 2 — value conservation

## Claim under test

Prompt §3.2: for every accepted delivery, `valueRemoved + remaining === starting` exactly.

## What the code does [SV]

`src/farmbench/engine/livestock-value.ts#removeHeadAndValue` enforces the equality as a precondition on returning (`:152-160`):

```
if (!safeInteger(valueRemoved) || !safeInteger(remaining) ||
    valueRemoved < 0 || remaining < 0 ||
    valueRemoved + remaining !== startingValue) throw RangeError('herd value write-down invariant failed')
```

Zero head always yields zero value (`:139-141`, `:149-151`). `applyMortalityWriteDown` (`:195-201`) reuses the same writer, so a death cannot create a second valuation path.

`src/farmbench/engine/ledger.ts#assertLedgerBalanced` (`:223`) and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (`:104`) guard the postings and state at each tick boundary. `lat.md/finance.md#Ledger` documents the balanced-posting rule.

## Runtime probe [RP]

- `{head:10, valueCents:1000}` request 3 → removed 300, remaining 700, sum 1000.
- Over-request 99 → removed 1000, remaining 0, sum 1000.
- Cohorts `[6,4]` re-apportioned to `[4,3]` for the 7 remaining head (integer allocation).

## Observed state changes / rejection codes / score effect

- A broken balance throws rather than mutating; the caller receives a rejection, not half-applied state.
- No runtime session probe was run to observe ledger deltas; this part is source-verified only.

## Bottom line

**Guarded** (source-verified + pure-function probe).
