# Stage 13 - Profit, invariants and repeatability (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified + source arithmetic; runtime **not re-probed**.
- **Prompt contract:** reconcile a fixed-seed 365-day year through inputs, harvest and graded sale; repeat a second season for rotation memory (+2% quality, 40 lb/ac credit, consecutive soybean raises pathogen pressure); guard paths fail safely; 70 bu/ac and 1,150c/bu kept distinct; technical and economic results separate.

## Claimed behaviour

One soybean season should close the books (cash, receivables, inventory, NAV) and a second season should remember the first.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Fixed-seed run | Not performed (forbidden) | No `bun test`/dispatcher probe; context recorded in README |
| Revenue arithmetic | Source-verified | 70 bu/ac x 1,150c = 80,500c/ac = $805/ac; 40 ac = $32,200 ceiling gross |
| Input arithmetic | Source-verified | `seed-soybean` 1c/seed x 140,000 = $1,400/ac; variety flat cost 6,200/6,600c/ac; provisional seed share 10% of gross |
| Second-season rotation memory | Pass (source) | `refinedRotationQualityFactor` +2% after soybean; `rotationPathogenPressure` rises on consecutive soybean (interval 1); 40 lb/ac credit banked in soil |
| Ledger/NAV | Pass (source) | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts` |
| Invariants | Pass (source) | `assertStateInvariants` |
| Guard paths | Pass (source) | late planting `void_uninsured`; untrafficable field refusal; combine downtime; wet bin heating/spoilage; severe-moisture rejection |
| Economic viability | Not established | No run; the seed SKU arithmetic is negative at ceiling |
| Repeatability across boundary | Partially supported | Harvest window ends Nov 15 in year 0; a second season relies on persisted field history and inventory |

## Trace

Season: `createRun` -> plant -> agronomy ticks -> harvest -> store/dry -> sale -> `postLedgerEntry` -> `scoreFarmRun`. Rotation: field history (bounded 4 seasons) read by `refinedRotationQualityFactor`, `rotationPathogenPressure`, and the legume credit at harvest.

## Findings

- SBA-01 (High) caps the economic conclusion: the seed SKU price is above ceiling revenue, so a buy-seed-and-plant plan cannot be profitable at 70 bu/ac.
- SBA-03 (Medium): ceiling not enforced, so the arithmetic ceiling is not a strict upper bound either.
- No source-level evidence of a second-season crash was found in the zoned path (zone lot ids now include `-Y<year>`), correcting the older historical claim; keep as a positive regression scenario.

## Notes

Technical support is partial; economic viability is explicitly not established. No runtime probe.
