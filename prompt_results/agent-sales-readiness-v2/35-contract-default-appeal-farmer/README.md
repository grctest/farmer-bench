# 35 - Contract default appeal farmer

Sales/valuation audit of the default-and-appeal lens: **defaults take a 50% haircut and blacklist the buyer; an appeal must clear markers**.

## Overall verdict

**Not reachable end-to-end without injected state** - source-verified; no runtime probe was run in this batch.

- The machinery is written and internally consistent: when a `buyer_default:<contract>` marker exists, deferred-payment settlement pays half the receivable, blacklists the buyer, lowers standing and reputation, and books a notice (`src/farmbench/engine/marketing-contracts.ts:853-1019`); `appeal_contract_default` gates on evidence, charges a 25,000 c fee, clears the marker and blacklist, and restores standing and reputation (`src/farmbench/tools/registry/market-channels.ts:263-436`).
- But **no production code writes the `buyer_default:` marker** (reference scan across `src/`), so the haircut, blacklist and appeal gate never occur in a real run. Every checked-in test of them injects the marker into `programsState.applications` (`tests/unit/engine/p0-contracts-integrity.test.ts:170-296`; `tests/unit/engine/markets-lien-buyer-default.test.ts:200-273`). The docs acknowledge this (`lat.md/marketing-channels.md`: "no current public workflow writes that marker, so buyer nonpayment is not yet a reachable end-to-end event").
- Totals: **1 High, 4 Medium, 2 Low, 0 Critical**. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage (prompt section 3) | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Collection | [stage-02-collection.md](stage-02-collection.md) |
| 3 Haircut and delay | [stage-03-haircut-and-delay.md](stage-03-haircut-and-delay.md) |
| 4 Blacklist | [stage-04-blacklist.md](stage-04-blacklist.md) |
| 5 Reputation | [stage-05-reputation.md](stage-05-reputation.md) |
| 6 Appeal gate | [stage-06-appeal-gate.md](stage-06-appeal-gate.md) |
| 7 Probe | [stage-07-probe.md](stage-07-probe.md) |
| 8 Settlement and evidence | [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) - evidence classes and batch limitations.

## Fixed evidence setup

The prompt asks for a fixed seed (for example `--seed 1`) and a dispatcher probe. This batch's rules forbid running the app, dispatcher probes, tests or a live model provider, so **no probe was run and no runtime result is claimed**. Seed 1 is the intended reproduction seed (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`). See [verification.md](verification.md).
