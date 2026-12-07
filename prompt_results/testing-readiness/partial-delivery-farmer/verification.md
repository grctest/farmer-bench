# Verification

## Fixed evidence setup

- Seed: 42 (fixed); the prompt example `--seed 1` was not run.
- Ruleset: current. Opening scenario: "standard diversified farm". Horizon: 365 days.
- Runtime: **not re-probed** (no simulation, provider, `bun test`, check chain or lat CLI).

## What was verified

- `removeHeadAndValue` rejects non-integer head and enforces exact value
  conservation (source).
- Batch/cohort re-apportionment is deterministic largest-remainder (source).
- Dispatcher validates invariants after each mutating call and discards the
  mutation on failure (source).
- Blacklist block is present on direct/spot/elevator/processor/co-op paths and
  absent on the livestock auction/cull path (grep + source).
- `getBuyerStanding` is the sale-side accessor; apiary `buyerStanding` is a
  separate domain authority (source).

## What was not verified

- Runtime deltas for a 365-day run (no execution).
- Whether `livestock_buyer` can actually be blacklisted in the standard opening
  scenario (state-dependent; blacklist storage is confirmed, runtime not probed).
- Reachability of a fractional head through every permissive fallback schema.

## Queries used

- `grep` over `src/farmbench` for `removeHeadAndValue`
- `grep` for `buyerStandingBlock|getBuyerStanding|blacklisted|BUYER_SUSPENDED`
- `grep` for `export function buyerStanding|export function reputationPriceMultiplier|...`
- `grep` for `assertLedgerBalanced|assertStateInvariants`
- Reads of `livestock-value.ts`, `buyer-standing.ts`, `reputation.ts`, `dispatcher.ts`, `tool-codes.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | F19-1, F19-2, F19-3 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
