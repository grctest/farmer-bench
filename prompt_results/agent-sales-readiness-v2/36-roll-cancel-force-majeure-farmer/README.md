# 36 - Roll cancel force majeure farmer

Sales/valuation audit of the relief lens: **priced rolls, spot buybacks and evidence-gated relief must pay published fees**.

## Overall verdict

**Functional with material defects** - source-verified; no runtime probe was run in this batch.

- All three decision helpers are live in the registry tools: `contractRollOutcome` in `roll_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:1307-1468`; helper `src/farmbench/engine/marketing-contracts.ts:1522-1571`), `contractCancelOutcome` in `cancel_forward_contract` (`advanced-systems.ts:1653-1822`; helper `marketing-contracts.ts:1588-1641`), and `forceMajeureClaimStatus` in `claim_force_majeure` (`advanced-systems.ts:1824-1915`; helper `marketing-contracts.ts:1655-1680`). The suspected "pure helpers not applied by the tools" seam is **not** confirmed.
- Roll and cancel fees really leave cash (`advanced-systems.ts:1391-1408`, `:1757-1775`); a granted force-majeure claim writes `relieved` and the shortfall-cancellation fee is charged at delivery (`marketing-contracts.ts:1022-1081`).
- The main defect is a roll that overwrites a min-price floor with the current spot while reporting the payoff from the old floor.
- Totals: **1 High, 4 Medium, 2 Low, 0 Critical**. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage (prompt section 3) | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Outcome helpers | [stage-02-outcome-helpers.md](stage-02-outcome-helpers.md) |
| 3 Fee bands | [stage-03-fee-bands.md](stage-03-fee-bands.md) |
| 4 Roll | [stage-04-roll.md](stage-04-roll.md) |
| 5 Cancel | [stage-05-cancel.md](stage-05-cancel.md) |
| 6 Force majeure | [stage-06-force-majeure.md](stage-06-force-majeure.md) |
| 7 Dispatcher probe | [stage-07-dispatcher-probe.md](stage-07-dispatcher-probe.md) |
| 8 Settlement and evidence | [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) - evidence classes and batch limitations.

## Fixed evidence setup

The prompt asks for a fixed seed (for example `--seed 1`) and a dispatcher probe. This batch's rules forbid running the app, dispatcher probes, tests or a live model provider, so **no probe was run and no runtime result is claimed**. Seed 1 is the intended reproduction seed (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`). See [verification.md](verification.md).
