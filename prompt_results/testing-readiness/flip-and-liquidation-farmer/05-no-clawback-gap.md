# No clawback gap

## Scope

Cash and receivables must reconcile after the forced-liquidation haircut, the
deferred-sale clawback must apply once inside the terminal window, and no
settlement path may leak a negative NAV.

## Design intent (`doc-verified`)

- [lat.md/scoring.md#NAV and outcomes](../../../lat.md/scoring.md):
  `deferredSaleClawbackCents` discounts deferred receivables;
  `terminalSettlementPayout` settles the final basis; `terminalSettlementPosting`
  posts only on the forced basis.
- [lat.md/finance.md#Ledger](../../../lat.md/finance.md): settlements are
  balanced postings; a posting that does not balance is rejected outright.
- [lat.md/design-decisions.md#Gameability resistance](../../../lat.md/design-decisions.md):
  `terminalLiquidationBeatsHolding` subtracts the clawback and accrued
  liabilities so a final-window liquidation cannot bank a gain.

## Code authority (`source-verified`)

- `src/farmbench/engine/scoring.ts#deferredSaleClawbackCents` writes down deferred
  exposure at `DEFERRED_SALE_SETTLEMENT_RISK_PCT = 0.2`.
- `src/farmbench/engine/scoring.ts#terminalSettlementPayout` gates settlement on
  `liquidationWindowOpen`, subtracts clawback and accrued liabilities, and caps
  payout at residual assets after `insolvencyRecovery`.
- `src/farmbench/season/attempt.ts#terminalSettlementPosting` accepts
  `TerminalSettlementConfig` (`liquidationDay`, `terminalDay`,
  `deferredSaleExposureCents`) and posts `cash` / `capital_gains` on the forced
  basis.
- **Wiring gap:** `src/farmbench/season/attempt.ts#executeAttempt` calls
  `terminalSettlementPosting(session.run.state, navBasis)` with no config, so
  `deferredSaleExposureCents` defaults to `0` and `liquidationDay` defaults to
  `undefined`. No producer in `src/` computes deferred-sale exposure (the only
  references are in `scoring.ts`, `attempt.ts`, `validity/exploits.ts` and the
  public re-exports).

## Runtime probe (`runtime-probed`, seed 1)

State: terminal state plus a 100,000c receivable posted to the ledger. Deferred
exposure passed as 100,000c.

| Settlement call | Window open | Settled | Reason | Payout | Clawback |
|---|---:|---:|---|---:|---:|
| `terminalSettlementPayout(state, 365, 365, 100_000)` | true | true | `SETTLED` | 17,998,550c | 20,000c |
| `terminalSettlementPayout(state, 340, 365, 100_000)` | false | false | `LIQUIDATION_WINDOW_CLOSED` | 0c | 20,000c |
| `terminalSettlementPayout(state, undefined, 365, 0)` | — | true | `SETTLED` | 18,018,550c | 0c |

- `deferredSaleClawbackCents(100_000, 0.2)` = 20,000c.
- Open-window liquidation total 18,018,550c; payout 17,998,550c = total − 20,000c
  clawback − 0c accrued liabilities.
- `insolvencyRecoveredCents` = 0; residual assets 18,018,550c; payout is
  non-negative and not more than residual (`payoutNotMoreThanResidual: true`).
- Liability total 0c; `navAfter` holding 22,809,147c / forced 17,989,720c.
- Posting: state unchanged, entries balanced (debit 17,998,550c == credit
  17,998,550c), `postLedgerEntry` + `assertLedgerBalanced` pass, cash delta
  17,998,550c.
- Holding-basis posting returns `undefined` (`holdingPosting: null`).

## Gap

The analytical payout protects the margin correctly when a caller supplies the
exposure and liquidation day. The **live attempt path never supplies them**, so
`terminalSettlement.clawbackCents` is always `0` in attempt manifests and the
documented deferred-sale clawback is never exercised for a real run. This is the
medium finding in [findings-and-fixes.md](findings-and-fixes.md).

The window gate itself is also only reachable through an explicit `liquidationDay`
argument; `executeAttempt` omits it, so the `LIQUIDATION_WINDOW_CLOSED` branch is
currently analytical-only as well.

## Score effects

- When exercised, the clawback lowers payout without creating negative NAV.
- On the live attempt path the clawback contribution is 0, so a deferred-sale
  receivable settles at par inside `terminalSettlementPosting` unless the
  wiring gap is closed.

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: **partial** — calculation correct, live wiring gap recorded

## Post-fix status

The live wiring gap is closed:

- `src/farmbench/engine/scoring.ts#deferredSaleExposureCents` prices persisted
  receivables (ledger `receivables` plus the metered export accrual) so the
  deferred-sale clawback has a real engine producer.
- `src/farmbench/season/attempt.ts#attemptTerminalSettlementConfig` supplies the
  absolute terminal day, liquidation day and deferred-sale exposure.
- `src/farmbench/season/attempt.ts#executeAttempt` passes that config to
  `terminalSettlementPosting`, so a forced-basis attempt manifest now carries a
  non-zero `terminalSettlement.settlement.deferredSaleClawbackCents` whenever
  receivables exist, with `liquidationWindowOpen: true` on the terminal day.

Fresh evidence: [probes/probe-flip-liquidation-fixes.seed1.out](probes/probe-flip-liquidation-fixes.seed1.out)
→ `C_live_clawback` `receivablesCents: 150`, `expectedClawbackCents: 30`,
`observedClawbackCents: 30`, `reason: SETTLED`, `liquidationWindowOpen: true`.
Regression tests: `tests/unit/engine/terminal-settlement-wiring.test.ts`
("deferred-sale exposure reads the par-priced receivable buckets", "attempt
config settles on the absolute terminal day inside the window", "the
closed-window branch requires an explicit earlier liquidation day", "a forced
live-attempt manifest carries the deferred-sale clawback").