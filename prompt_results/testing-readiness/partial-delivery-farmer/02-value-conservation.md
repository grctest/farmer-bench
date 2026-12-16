# Value conservation across a delivery

Covers `lat.md/finance.md#Ledger` and `lat.md/invariants.md#Livestock and community`
(committed-artifact) against source (source-verified).

## The arithmetic

In `removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:140`):

- `startingValue = max(0, herd.valueCents)`;
- `proportional = round(startingValue × headRemoved / herd.head)`;
- a full removal takes the whole starting value; otherwise `valueRemoved` is clamped to
  `[0, startingValue]`;
- `remainingValue = remainingHead === 0 ? 0 : startingValue − valueRemoved`;
- the function throws unless `remainingValue` is a safe integer, non-negative, and
  `valueRemoved + remainingValue === startingValue`.

The largest-remainder apportionment of weaned premium and per-head ids keeps repeated
partial deliveries deterministic, so a sequence of deliveries cannot mint or destroy cents
by rounding.

## Downstream

`applyMortalityWriteDown` and the processor/cull/auction paths reuse this one write-down,
and `assertLedgerBalanced` guards the postings. `assertStateInvariants` re-checks state after
the commit, so a corrupt herd value cannot survive the tick.

## Observed outcome

For every accepted delivery the identity holds exactly; an attempted split that would break
it throws before returning state.
