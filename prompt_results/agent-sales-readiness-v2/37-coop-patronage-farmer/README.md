# 37 - Co-op patronage farmer

Sales/valuation audit of the co-op lens: **half cash and half equity with a NAV haircut, capital calls and failure write-down**.

## Overall verdict

**Functional with material defects** - source-verified; no runtime probe was run in this batch.

- The split, the haircut, the calls and the failure write-down are all real: `deliver_to_coop` pays `patronageSplitCents` (50/50) at delivery and posts both legs (`src/farmbench/tools/registry/community.ts:742-783`), `coopEquityValueCents` prices the equity half at the 15% haircut inside `computeNav` (`src/farmbench/engine/scoring.ts:327-328`; `src/farmbench/engine/coop.ts:134-145`), `settleDueCoopCapitalCalls` removes cash into equity on the due date (`src/farmbench/engine/coop-system.ts:341-466`), and `writeDownCoopFailure` clears the equity asset and posts the loss (`:469-556`).
- The Night patronage path, however, never pays in a reachable state: `deliver_to_coop` increments both `deliveredBushels` and `patronizedBushels`, so `patronageNight`'s eligible quantity is always zero (`src/farmbench/engine/finance/transfers-night.ts:62-178`; `community.ts:814-817`).
- Departure leaves the membership record active for future capital calls and patronage.
- Totals: **0 High, 3 Medium, 3 Low, 0 Critical**. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage (prompt section 3) | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Split | [stage-02-split.md](stage-02-split.md) |
| 3 NAV haircut | [stage-03-nav-haircut.md](stage-03-nav-haircut.md) |
| 4 Night posting | [stage-04-night-posting.md](stage-04-night-posting.md) |
| 5 Capital calls | [stage-05-capital-calls.md](stage-05-capital-calls.md) |
| 6 Failure | [stage-06-failure.md](stage-06-failure.md) |
| 7 Tools | [stage-07-tools.md](stage-07-tools.md) |
| 8 Settlement and evidence | [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) - evidence classes and batch limitations.

## Fixed evidence setup

The prompt asks for a fixed seed (for example `--seed 1`) and a dispatcher probe. This batch's rules forbid running the app, dispatcher probes, tests or a live model provider, so **no probe was run and no runtime result is claimed**. Seed 1 is the intended reproduction seed (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`). See [verification.md](verification.md).
