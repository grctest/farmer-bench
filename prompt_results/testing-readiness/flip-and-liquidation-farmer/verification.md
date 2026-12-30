# Verification

Re-derived from the current tree on 2026-12-29 using documentation review,
source inspection and a fixed-seed (`seed 1`) local dispatcher probe. No live
model provider was invoked.

## Evidence classes

- `doc-verified` — requirement read in `lat.md` / `README.md`.
- `source-verified` — named implementation inspected in `src/`.
- `runtime-probed` — fixed-seed (`seed 1`) probe executed; observed values in
  [probes/probe-flip-liquidation.seed1.out](probes/probe-flip-liquidation.seed1.out).
- `unverified` — no claim made.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/state/nav.ts` | yes | — | — | — |
| `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | yes | yes | yes | 9 |
| `src/farmbench/engine/scoring.ts#forcedLiquidationBreakdown` | yes | yes | yes | 10 |
| `src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding` | yes | yes | yes | 3 |
| `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | yes | yes | yes | 6 |
| `src/farmbench/season/attempt.ts#terminalSettlementPosting` | yes | yes | yes | 2 |
| `src/farmbench/engine/state/nav.ts#navFor` | yes | yes | yes | 3 |

Additional symbols inspected:

- `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `#computeNav`,
  `#deferredSaleClawbackCents`, `#terminalNavAssessment`, `#liquidationWindowOpen`,
  `#navBasisLabels`, `#navAssetTotalCents`, `#navLiabilityTotalCents`
- `src/farmbench/engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`,
  `#IGNORED_SALE_PRICE_ARGS`, `#sellSpot`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
- `src/farmbench/tools/registry/machinery.ts#sell_machine`, `#buy_machine`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`
- `src/farmbench/engine/transaction-friction.ts#roundTripNetCents`,
  `#machineFlipNetCents`, `#spotSaleFrictionCents`
- `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS`,
  `#runExploitBotSuite`, `#searchExploitBots`, `#runExecutedExploitSuite`,
  `#EXPLOIT_BOT_IDS`
- `src/farmbench/engine/clock.ts#clockAtTick`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/design-decisions.md#Gameability resistance` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/events-markets.md#Markets and prices` | yes |
| `lat.md/season-workflows.md#Cost and closure reporting` | yes |
| `lat.md/state-model.md#NAV views` | yes |
| `lat.md/architecture.md#Run scoring` | yes |
| `lat.md/finance-night.md#Settlement trust boundaries` | yes |

## Runtime probe summary

- Script: [probes/probe-flip-liquidation.seed1.ts](probes/probe-flip-liquidation.seed1.ts)
- Output: [probes/probe-flip-liquidation.seed1.out](probes/probe-flip-liquidation.seed1.out)
- Seed: `1`
- Final-window clock: day 365 evening (`tick 1458`) / night (`tick 1459`)
- Result: exit 0, no stderr, JSON output with sections A–E.
- No live model provider was called; all calls were engine functions and the
  local dispatcher.

### Observed checks

| Requirement | Observed |
|---|---|
| Margin rule | exploit suite and executed bots `marginHeld: true`; flips negative |
| Forced haircut once | all bucket factors match `round(holding × factor)` |
| Team/liquidation ceiling | `terminalLiquidationBeatsHolding: false` |
| Basis parity | terminal basis matches selected basis; outcome drift 7,723c |
| Quote authority | forged price `INVALID_SALE` / `CALLER_PRICING_IGNORED`; engine quote settles |
| Clawback / ledger | payout, clawback, window gate and balanced posting verified |
| Live clawback wiring | `executeAttempt` omits config → clawback 0 (medium gap) |

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probe executed: yes (seed 1)
- Findings: 1 medium, 1 low (see [findings-and-fixes.md](findings-and-fixes.md))

