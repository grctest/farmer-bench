# Stage 1 - Ruleset parity

## Does enabling zones and grid leave the canonical hash and opening/final NAV unchanged for `standard`?

**The parity check proves the inverse direction (source-verified).**

`checkRulesetParity` (performance.ts:434-486):

1. Creates one realism run (`createRun({seed})`) - in this checkout
   `resolveRunConfig` always stamps `realism_v1` with `cellM:1`, zones and grid on.
2. Builds a second "standard" run by projecting the realism opening state
   through `standardParityProjection` (stripping realism-only seams).
3. Ticks both for `RULESET_PARITY_DEFAULT_TICKS`.
4. `standardHash = stateHash(standardParityProjection(realismFinalState))`,
   `controlHash = stateHash(standardRun.state)`, `hashIdentical = standardHash
   === controlHash`.
5. `navIdentical` compares opening NAV (realism vs projected standard) and
   final NAV (realism vs standard control).
6. `pass = realismDomainsActive && hashIdentical && navIdentical`, where
   `realismDomainsActive = gridTickEnabled(realismOpening.state)`.

So it proves the realism tick, projected back to the standard shape, equals a
standard-shaped control run - i.e. realism is an additive overlay that
preserves the standard hash/NAV. That is exactly the "without changing
`standard` hashes" contract, tested from the realism side.

## Where it runs

Only `scripts/validity-gates.ts#runSelfCheck` (373, 403) and presumably tests.
It is not in `RELEASE_COMMANDS` and not part of `--collect`.
