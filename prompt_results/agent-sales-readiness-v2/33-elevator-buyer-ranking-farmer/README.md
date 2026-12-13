# 33 - Elevator buyer ranking farmer

Sales/valuation audit of the buyer-ranking lens: **offers ranked by net revenue, caller basis ignored, competitor occupancy should not secretly touch the queue or price**.

## Overall verdict

**Functional with material defects** - source-verified; no runtime probe was run in this batch.

- The ranking helper is live: `elevatorBuyerAlternatives` is called by `rankHaulDestinations`, which is called by `get_elevator_matrix`, `haul_load`, `settle_elevator`, `sell_spot` and storage overflow. It sorts by net revenue (`netRevenueCents`), then queue wait, then buyer id (`src/farmbench/engine/elevator.ts:619-700`; callers in `src/farmbench/tools/registry/logistics.ts:443-537`, `:842`, `:1044`, `:1567`; `markets-tool-sell-spot.ts:311`; `storage.ts:1969`). The suspected "pure helper never called by the sale tool" seam is **not** confirmed.
- The defects are that the ranked net revenue is not the amount settlement pays, competitor occupancy is a static catalog share rather than a dynamic action, and the capacity readouts behind the ranking disagree with the booking gate.
- Totals: **0 High, 4 Medium, 3 Low, 0 Critical**. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage (prompt section 3) | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Alternatives | [stage-02-alternatives.md](stage-02-alternatives.md) |
| 3 Basis rejection | [stage-03-basis-rejection.md](stage-03-basis-rejection.md) |
| 4 Competitor occupancy | [stage-04-competitor-occupancy.md](stage-04-competitor-occupancy.md) |
| 5 Queue interaction | [stage-05-queue-interaction.md](stage-05-queue-interaction.md) |
| 6 Rank tool | [stage-06-rank-tool.md](stage-06-rank-tool.md) |
| 7 Realized buyer | [stage-07-realized-buyer.md](stage-07-realized-buyer.md) |
| 8 Settlement and evidence | [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) - evidence classes and batch limitations.

## Fixed evidence setup

The prompt asks for a fixed seed (for example `--seed 1`) and a dispatcher probe. This batch's rules forbid running the app, dispatcher probes, tests or a live model provider, so **no probe was run and no runtime result is claimed**. Seed 1 is the intended reproduction seed (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`). See [verification.md](verification.md).
