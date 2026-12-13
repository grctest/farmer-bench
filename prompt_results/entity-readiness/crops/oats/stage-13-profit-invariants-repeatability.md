# Stage 13 - Profit, invariants and repeatability (`oats`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified + source arithmetic; runtime **not re-probed**.
- **Prompt contract:** reconcile a fixed-seed 365-day oats year through the 2.5 bu/ac seed (32 lb/bu), 60 lb/ac N, P/K, lime, protection, 340 L/ha planting, fuel, drying, freight, insurance, custom work, then the 400c/bu grain sale plus straw, receivables, inventory, NAV; low 32 lb/bu and 90 bu/ac produce sensible bushel accounting; second season rotation memory; guard paths fail safely; do not infer profitability.

## Claimed behaviour

One oats season should close the books and a second season should remember the first.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Fixed-seed run | Not performed (forbidden) | Context in README |
| Revenue arithmetic | Source-verified | 90 bu/ac x 400c = 36,000c/ac = $360/ac; 40 ac = $14,400 ceiling gross (+ straw) |
| Seed arithmetic | Source-verified | `seed-oats` 45c/bu x 2.5 bu/ac = 112.5c/ac = $1.125/ac; variety flat cost 5,400c/ac |
| Ledger/NAV | Pass (source) | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts` |
| Invariants | Pass (source) | `assertStateInvariants` |
| Second-season memory | Pass (source) | rotation quality/pathogen pressure; 4-season field history |
| Guard paths | Pass (source) | late planting void; untrafficable; combine downtime; wet bin; severe moisture rejection |
| Economic viability | Not established | No run; full cost side not reconciled |

## Trace

Season: `createRun` -> plant -> agronomy ticks -> harvest -> store/dry -> sale -> `postLedgerEntry` -> `scoreFarmRun`. Rotation: field history read by `refinedRotationQualityFactor` and `rotationPathogenPressure`.

## Findings

- OA-01 and OA-02 limit the marketing side; OA-03 limits the ceiling.
- The seed SKU arithmetic is the one crop in this batch where the advertised seed price is sane.

## Notes

Technical support is partial; economic viability is not established. No runtime probe.
