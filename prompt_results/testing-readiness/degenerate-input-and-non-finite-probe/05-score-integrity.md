# Edge 5: score integrity

Objective 5 - NAV and the terminal outcome stay finite and reconcilable after
every rejected probe.

## Intended behaviour

`lat.md/scoring.md#NAV and outcomes`: NAV is integer cents on a tagged basis
(holding or forced liquidation), the outcome selects the terminal basis, and
profit reconciles terminal minus opening.

## Source evidence

- `src/farmbench/engine/scoring.ts#assembleNav:918-1046` computes every bucket
  with `Math.round(sum * haircut)` and then rejects the whole breakdown if any
  bucket - including `total` - is not a safe integer (`:1040-1044`). `NaN` and
  `Infinity` cannot survive that loop.
- `navCore:1053-1060` and `computeNav:1063-1069` are thin folds over it;
  `forcedLiquidationNav:1271+` uses the same fold with the forced haircut table
  (`FORCED_LIQUIDATION_HAIRCUTS:1084-1110`).
- `src/farmbench/engine/scoring.ts#scoreFarmRun:1320-1389`:
  bankruptcy overrides a caller-supplied outcome (`:1329-1331`), the terminal
  basis is holding only for `completed` (`:1350-1352`, `:1373-1376`), the
  breakdown is computed on both bases, and `profitCents = terminal.total -
  opening.total` (`:1377`).
- `src/farmbench/persistence/persisted-json.ts#parsePersistedScore:200-235`
  re-checks safe integers and `profitCents === terminal.total - opening.total`
  on read; `parsePersistedOutcome:252-266` fails closed on unknown outcomes.
- `src/farmbench/engine/state/nav.ts#navFor` / `#assessNavAcrossStates` route
  totals through `assertSafeInteger` per `lat.md/state-model.md#NAV views`.

## Assessment

**Pass.** Every published NAV bucket is a checked safe integer, and the score
is persisted only if its parser re-validates the same reconciliation. A
rejected probe (schema, money, invariant) leaves state and score untouched
because the dispatcher drops the mutated state before it is adopted
(`dispatcher.ts:1540-1556`).

One theoretical note (not counted as a finding): `profitCents` at
`scoring.ts:1377` is a plain subtraction of two safe integers, which can exceed
the safe range for extreme opposite-sign totals; `parsePersistedScore` would
then reject the score at persistence. Given realistic NAV magnitudes this is
unreachable, and it fails closed rather than storing a wrong number.

Runtime not re-probed.
