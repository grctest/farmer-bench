# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. **Runtime not re-probed:** no provider, test suite, check chain
or `lat` CLI was run. No NAV measurement was taken.

## What was verified

- The zero-profit margin rule exists with `MARGIN_RULE_MAX_PROFIT_CENTS = 0`
  and is applied by `buildExploitResult` (`validity/exploits.ts:41,336-352`).
- `roundTripNetCents` is non-positive by construction
  (`transaction-friction.ts:242-280`).
- `settledLotPriceCents` makes the engine quote authoritative and never reads a
  caller price (`market-sale-paths.ts:467-473`).
- The forced basis selects `FORCED_LIQUIDATION_HAIRCUTS` once through `navCore`
  (`scoring.ts:767-774,1107-1113`).
- `scoreFarmRun` resolves bankruptcy authoritatively and returns both bases
  (`scoring.ts:1028-1100`); `navFor` labels each basis (`state/nav.ts:29-35`).
- `terminalSettlementPayout` subtracts clawback/accrued liabilities and clamps
  payout at zero (`scoring.ts:1430-1485`); `assertLedgerBalanced` checks global
  and per-posting balance (`ledger.ts:377-407`).

## What was not verified

- No flip or liquidation run was executed, so realized profit in the final
  window is unmeasured (the economic result is reasoned, not observed).
- The exploit bots were not run; their margins are read from source.
- Whether a genuine intra-window price move can beat friction under a specific
  seed is not determined.

## rg queries used

- `FORCED_LIQUIDATION_HAIRCUTS|ZERO_PROFIT|zeroProfit|zero-profit|MIN_PROFIT|marginCents` in `engine`.
- `same.day|same.phase|flip|round.trip|wash.sale` in `engine`.
- `MARGIN_RULE_MAX_PROFIT_CENTS|roundTripFlipBot|machineFlipBot|spreadScalpBot|maxProfitCents|assertExploitBotCoverage` in `validity/exploits.ts`.
- `navCore|haircuts\[|haircut` in `scoring.ts`.
- `terminalSettlementPayout|terminalSettlementPosting|deferredSaleClawbackCents`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 2 findings; 5 stages |
| committed-artifact | design docs |
| runtime-probed | 0 |
| historical | 0 |

## Verdict

Fully functional for the audited properties; 2 Low notes. Economic outcome not measured.
