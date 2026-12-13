# Stage 12 - Profit, invariants and repeatability

**Prompt claim.** Reconcile a fixed-seed 365-day year through line cost, labour, energy, packaging and any bouquet inputs against graded bunch/bouquet sales actually booked, then repeat a second season to prove batch state, shelf life and grade distribution persist. Do not infer line profitability from a scripted reference or one seed; report technical support and economic viability separately.

**Stage verdict: Partial - technically repeatable, the grading bench is economically negative at the stated labour rate, the bouquet line positive.**

## Economic reconciliation (source-derived, not a run)

Basis: cut_flowers 650c/bunch at 0.8 lb/bunch = 1,791.3c/kg (`crops/cut_flowers.json:44-48`, `flower-contract.ts:57-62`); sunflower_flowers 900c/bunch at 1.2 lb = 1,653.5c/kg; bench labour 12 min/kg at 30c/min (`postharvest.ts:96`, `:193`); bench energy 2c/kg (`:97`); bench premium 15% (`:96`); bouquet labour 40 min/kg at 25c/min (`value-added-processing.ts:161`, `:404`); bouquet energy 60c/kg (`:160`); bouquet yield 0.92 (`:163`); bouquet register 4,200c/kg (`:169`).

| Line (per kg raw) | As shipped (`/60`) | As named (per minute) |
|---|---|---|
| flower_grading net | +248.7 | **-93.3** |
| flower_grading per day (300 kg) | +74,610 | **-27,990** |
| bouquet net | +1,979.4 | **+1,012.7** |
| bouquet per day (160 kg) | +316,704 | **+162,032** |
| wreath net | +1,162.0 | -146.3 |
| dried_flowers net | -126.3 | -531.3 |

Capital: bench 350,000c, bouquet line 1,800,000c, cooler 400,000c. At the named labour rate the bench never recovers its capital on cut flowers; the bouquet line recovers 1.8M in about 11.1 days at full capacity. These are transformation margins, before the cost of growing the flowers; one arithmetic case does not establish entity profitability.

The graded bunch sale adds a second wrinkle: at `sell_direct` a graded lot settles at `min(book, bunch quote)`, so the 15% bench premium is only realised when the florist channel quote exceeds the booked value. The bouquet, being a `processed_*` flower good, prices from the grade-adjusted register instead.

## Invariants and repeatability

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| State invariants each tick | `invariants.ts:152` -> `assertValueAddedState` (`invariants-extra.ts:941-993`) + `assertHistoryAndGradedLots` (`:2137-2225`) | source-verified | PASS |
| Graded stamps valid and unique | `invariants-extra.ts:2193-2225` | source-verified | PASS |
| Batch shape valid | `invariants-extra.ts:944-993` | source-verified | PASS |
| Batch-to-line/lot references | not checked | source-verified | GAP (FG-11 area) |
| Batch state persists a second season | batches retained until sold/disposed; `batchSequence` high-water | source-verified | PASS |
| Shelf life persists | produced day + shelf life recomputed from persisted fields | source-verified | PASS |
| Grade distribution persists | florist grade stored on lots/quality snapshots and decayed at Night | source-verified | PASS |
| Lines persist | `extendedSystems.postharvest.lines` / `valueAdded.lines` are not cleared at a year boundary | source-verified | PASS |
| A fixed-seed 365-day run is repeatable | not executed in this audit | runtime-probed | **NOT RE-PROBED** |

## Findings

- FG-04 (High): labour unit defect.
- FG-05 (Medium): the line neither cools nor packs.
- FG-08 (Medium): parallel expiry clocks.
