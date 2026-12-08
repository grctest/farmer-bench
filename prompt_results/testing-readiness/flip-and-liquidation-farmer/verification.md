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

## Enhancement pass

### Re-verified (source-verified)

- F49-1: `validity/exploits.ts:41` (`MARGIN_RULE_MAX_PROFIT_CENTS = 0`),
  `:44-58` (`roundTripFlipBot`), `:336-352` (`buildExploitResult`);
  `engine/transaction-friction.ts:248-283` (`roundTripNetCents`). Corrected
  premise: the helper is non-positive only when the sell bid does not exceed the
  buy ask; it does not enforce that ordering.
- F49-2: `engine/scoring.ts:798-820` (margin/receivables/prepaid/coop at par,
  `:807-813`), `:1451` (`liquidation.margin` in cash recovery), payout clamp at
  `:1469-1476`.
- Stage claims: `navCore` `:767-774`, `forcedLiquidationBreakdown` `:1107-1113`,
  `SCORING_POLICY_HASH` `:859-869`, `settledLotPriceCents`
  `engine/market-sale-paths.ts:474`.

### Not re-verified

- No run, test suite, provider or lat CLI was executed (brief constraint), and
  the exploit bots were not run. Final-window realized profit and the economic
  verdict remain unmeasured.

### Read/grep queries used

- `grep settledLotPriceCents` in `engine/market-sale-paths.ts`.
- `grep export function waterStress...` (unrelated file-path behaviour noted: the
  grep tool searched the whole tree when given a file path).
- Reads: `validity/exploits.ts:30-74,320-364`;
  `engine/transaction-friction.ts:235-289`; `engine/scoring.ts:735-794,845-884,
  1085-1129,1425-1494`; `engine/market-sale-paths.ts:455-539`;
  all stage documents in this report directory.

### Evidence-class summary

source-verified 2 findings (F49-1, F49-2); runtime-probed 0; committed-artifact 0;
historical 0. Runtime not re-probed.
