# Verification

## Fixed setup

- Seed 42 (prompt suggests `--seed 1`; only market prices depend on the seed), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No run, liquidation or sale was executed; no test suite or model provider was run. Evidence is source + committed artifacts only.

## What was verified

- `scoreFarmRun` computes both bases and forces the liquidation basis for a non-completed outcome; bankruptcy overrides a caller `'completed'` (`src/farmbench/engine/scoring.ts:1320-1360`).
- `FORCED_LIQUIDATION_HAIRCUTS` is one table applied per bucket, with cash-like buckets at par (`:1084-1110`).
- `terminalSettlementPayout` clamps the payout to `[0, residualAssets]` and includes margin in cash recovery (`:1731-1790`).
- `terminalSettlementPosting` posts only on the forced basis as a balanced cash/capital-gains entry (`src/farmbench/season/attempt.ts:155-186`).
- `navFor` selects holding versus forced (`src/farmbench/engine/state/nav.ts:33-36`).
- `settledLotPriceCents` resolves the engine quote and persisted quality; the caller cannot set the price (`src/farmbench/engine/market-sale-paths.ts:466-560`).
- `MARGIN_RULE_MAX_PROFIT_CENTS = 0` is consumed only by validity probes (`src/farmbench/validity/exploits.ts:41-100`), and `roundTripNetCents` does not enforce bid <= ask (`src/farmbench/engine/transaction-friction.ts:248-283`).
- `terminalLiquidationBeatsHolding` has no production caller (`src/farmbench/engine/scoring.ts:1797-1815`).
- `assertLedgerBalanced` exists as the ledger guard (`src/farmbench/engine/ledger.ts:429`).

## What was not verified

- No final-window flip was executed, so realized profit is unmeasured.
- No forced liquidation was executed, so the payout and posting were read, not observed.
- No invariant sweep executed.

## Queries used (rg/grep equivalents)

- `FORCED_LIQUIDATION_HAIRCUTS|scoreFarmRun|terminalSettlementPayout|terminalLiquidationBeatsHolding` in `src/farmbench/engine/scoring.ts`.
- `settledLotPriceCents|SettledLotPrice` in `src/farmbench/engine/market-sale-paths.ts`.
- `navFor` in `src/farmbench/engine/state/nav.ts`.
- `MARGIN_RULE_MAX_PROFIT_CENTS|roundTripFlipBot|spreadScalpBot` in `src/farmbench/validity/exploits.ts`.
- `roundTripNetCents` in `src/farmbench/engine/transaction-friction.ts`.
- `terminalSettlementPosting` in `src/farmbench/season/attempt.ts`.
- `assertLedgerBalanced` in `src/farmbench/engine/ledger.ts`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Terminal basis is forced for non-completed outcomes | source-verified | `src/farmbench/engine/scoring.ts:1326-1351` |
| Haircuts applied once per bucket | source-verified | `src/farmbench/engine/scoring.ts:1084-1110`, `:920-1030` |
| Payout clamped non-negative | source-verified | `src/farmbench/engine/scoring.ts:1768-1775` |
| Terminal posting is balanced and forced-only | source-verified | `src/farmbench/season/attempt.ts:155-186` |
| Sale price is the engine quote | source-verified | `src/farmbench/engine/market-sale-paths.ts:466-560` |
| Margin rule is evidence-only | source-verified | `src/farmbench/validity/exploits.ts:41-100` |

Evidence classes: source-verified for all findings; runtime-probed none; committed-artifact none; historical none.
