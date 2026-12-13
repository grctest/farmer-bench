# Stage 6 - Hub assertion

Does `assertStateInvariants` check every quantity and money field on each commit?

## What works

- The hub calls `assertNonNegative` on every invocation (`invariants.ts:128,1419-1558`), and the sweep does cover the fields most likely to corrupt settlement: cash (separately, `:1533-1535`), debt, loans, inventory quantity and value, livestock head and value, apiary value/population, obligations, ledger account totals and scheduled amounts.
- Inventory lot `quantity` must be a non-negative safe integer; only `workOrders.<id>.acres` is allowed to be fractional (`invariants.ts:1546-1558`).
- The hub runs at every validated tick, tool commit, facade transition and persisted read (see the call graph in the sibling fail-fast audit).

## What is missing

- `S-04` (Medium): the sweep is a hand-maintained allowlist, not "every quantity and money field". Fields not listed are unchecked (labour wages, contract receivables, insurance amounts, market/option money, herd weight/age, apiary honey, structure condition, machine condition/odometer, posting entry amounts). A new seam is only swept if someone remembers to add it - the same sync burden `lat.md/invariants.md` describes for optional seams.
- Non-finite values: many comparisons in the sweep and in domain validators are `value < 0 || value > max`, which are false for `NaN` (e.g. `invariants-livestock.ts#assertPredationState:210-250`). For the `/`-listed values the `Number.isSafeInteger` predicate does reject `NaN`; the gap is in the domain validators that use comparisons.
- A fractional lot quantity is rejected (good), but only after the fact: the producing tool call fails with `VALIDATION_ERROR`/`INVARIANT_VIOLATION` rather than the writer refusing the fractional value with a precise message (`S-01`, `S-02`).

## Exact fix

Derive the sweep from the state type (or a registry of money/quantity paths) so new fields cannot be forgotten; add the missing seams; use finite-aware predicates everywhere.

## Verdict

Partially functional: the hub catches many violations, but the claim "checks every quantity and money field" is not true.
