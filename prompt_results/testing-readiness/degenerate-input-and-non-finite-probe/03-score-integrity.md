# 03 - Score integrity

Prompt criterion 5: NAV and terminal outcome stay finite and reconcilable after
every rejected probe.

## Guard chain

1. Handler boundary: a rejected handler returns the input state; the dispatcher
   adopts a new state only after `assertStateInvariants` and
   `assertNoCatalogReferences` pass (`dispatcher.ts` 1620-1639).
2. `engine/state/invariants.ts#assertStateInvariants` (127-240) runs clock,
   unique-id, non-negative, finance, ledger and per-domain checks in a fixed
   order; `#assertSummaryInvariants` (243-273) runs on every tick and re-checks
   `finance.cashCents` and the core counters as safe integers.
3. `engine/scoring.ts#assembleNav` (886-1014) rejects any non-safe-integer NAV
   bucket, including the total (1008-1013), so `NaN`/`Infinity` cannot escape as
   a score.
4. `#reconcileNavBreakdown` (1424-1447) checks `total === assets - liabilities`
   and rejects unsafe cents, and `#assertNavBreakdownReconciles` (1450-1460)
   throws on any difference.

## Runtime probes

On the unmodified opening state of seed 1:

- `computeNav(...).total` is a safe integer and reconciles;
- `scoreFarmRun(state, state).profitCents` is a safe integer.

Play CLI (`/tmp/opencode/probe57-nav.txt`): `get_nav_breakdown`, then an invalid
`plant_field`, then `get_nav_breakdown` again:

| Point | Holding total | Forced total | Balanced |
|---|---|---|---|
| Before rejected call | 22,511,000c | 17,592,600c | true / true |
| After rejected call | 22,511,000c | 17,592,600c | true / true |

The rejected call returned `VALIDATION_ERROR` and moved no score value.

## Terminal outcome

`scoreFarmRun` (1291-...) resolves the basis from the outcome and treats
bankruptcy as authoritative (1297-1300), so a caller-supplied `completed`
cannot select the holding basis for a bankrupt state. No probe produced a
non-finite outcome or basis.
