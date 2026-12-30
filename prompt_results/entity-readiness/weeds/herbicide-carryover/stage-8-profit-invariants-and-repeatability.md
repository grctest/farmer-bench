# Stage 8 — Profit, invariants and repeatability

**Question.** Reconcile a fixed-seed year for `herbicide carryover` through tool costs and the yield/grade preserved, repeat a second season to prove state persistence and `assertStateInvariants` holds, and report technical support and economics separately.

**Gate verdict: Not verified** for runtime (no fixed-seed 365-day run was authorized). **Source-derived: concise support exists, but economics are not proven.**

## Technical support (source-verified)

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| State persists tick/phase/year | Decay runs every tick; no year reset; invariant runs after every tick | `src/farmbench/engine/agronomy.ts:1525`; `src/farmbench/engine/tick.ts:83–125`; `src/farmbench/engine/clock.ts:112–140` | source-verified |
| Invariant coverage | `assertFieldChemicalState` bounds `herbicideCarryover` 0..1 and is registered in the invariant hub; `assertStateInvariants` runs from `runTick` by default | `src/farmbench/engine/state/invariants.ts:191, 256, 750–756`; `src/farmbench/engine/tick.ts:116–120` | source-verified |
| Settlement path | `soilMemoryYieldFactor` (0.10 weight) enters the daily quality product in agronomy; `plantingFitness` (0.15 weight) enters `yieldPotential` at plant completion; harvest cash consumes those | `src/farmbench/engine/yield.ts:384–393`; `src/farmbench/engine/agronomy.ts:1869`; `src/farmbench/engine/crop-completion.ts:851–857`; `src/farmbench/engine/yield.ts:10–25` | source-verified |
| Writer reachability | On the canonical zoned opening, the only carryover writer is skipped (HC-01), so the source-derived economics below apply only to unzoned fields (or after the HC-01 fix) | `src/farmbench/engine/scheduler/index.ts:2664–2701`; `src/farmbench/engine/crop-zone-commit.ts:1886–1947` | source-verified |
| No hidden duplicate | Only the spray writer and the decay kernel write `herbicideCarryover`; no caller-controlled value | `src/farmbench/engine/crop-operations.ts:1212`; `src/farmbench/engine/agronomy.ts:1607` | source-verified |
| Runtime probe | Not performed (no operator authorization) | — | not runtime-probed |

## Source-derived economics (one acre, opening field F-001, OM 4.2 %, corn ceiling 220 bu/ac @ 460 ¢/bu = 101,200 ¢/ac)

Arithmetic only: this establishes magnitudes, not a realized run.

| Day after a full-rate herbicide | Carryover `0.25 × 0.9548^d` | Plant-back days `round(c × 30)` | Combined yield drag `1 − (1 − 0.15c)(1 − 0.10c)` | Revenue at risk |
| --- | --- | --- | --- | --- |
| 0 | 0.2500 | 8 | 6.1 % | 6,170 ¢/ac |
| 1 | 0.2387 | 7 | 5.9 % | 5,940 ¢/ac |
| 4 | 0.2078 | 6 | 5.1 % | 5,180 ¢/ac |
| 6 (first legal day) | 0.1894 | 6 | 4.68 % | 4,736 ¢/ac |
| 20 | 0.0993 | 3 | 2.46 % | 2,490 ¢/ac |
| 30 | 0.0626 | 2 | 1.56 % | 1,580 ¢/ac |
| 60 | 0.0157 | 0 | 0.39 % | 400 ¢/ac |

- **Tool cost (ladder, per acre):** weeder 800 ¢ (0.4 h), hoe 1,400 ¢ (0.6 h), herbicide 2,800 ¢ (0.1 h) — `WEED_TOOL_ECONOMICS` (`src/farmbench/engine/application-constraints.ts:1619–1630`).
- **Chemical product cost on top:** herbicide-broadleaf 1,850 ¢/L × max 2.5 L/ac = 4,625 ¢/ac at completion (`src/farmbench/catalog/data/products/crop_protection.json:6–12`; consumed in `spray_field` completion).
- **Capital:** starting fleet has no weeder/hoe/sprayer; `mechanical_weeder` 900,000 ¢, `row_hoe` 400,000 ¢, `sprayer_pull_60ft` 2,200,000 ¢ (`equipment.json:663–700, 1001–1045`). For the 40-ac opening field, a one-season unamortized weeder purchase is 22,500 ¢/ac and the hoe 10,000 ¢/ac, dwarfing the per-pass ladder costs.
- **Reconciliation:** a full-rate herbicide pass costs 7,425 ¢/ac all-in and, if the field is planted on the first legal day (day 6), leaves a ~4,700 ¢/ac residue drag on the following corn crop — so the residue decision is economically comparable to the pass itself. Waiting to day 20 halves the drag (~2,500 ¢/ac) at the cost of a later planting window. A single early-season spray decays to <0.1 by day ~37 and is below the 1-day plant-back threshold by day ~60, so the second season shows ~0 residue unless the spray is late or stacked.
- **Weeder economics:** 800 ¢/ac ladder + 900,000 ¢ implement; on large weeds it is rejected (`WEED_TOO_LARGE_FOR_MECHANICAL`), so the cheap path is unavailable exactly when seedbank control matters most.
- **NAV:** carryover is not a NAV bucket; it reaches cash only through yield/grade at harvest. No double-counting.

## Repeatability

- **Second season (source-verified):** the persisted residue survives the year boundary and continues decaying; the work order history survives, so plant-back elapsed stays correct across the boundary; resistance rebuilds year-scoped from the same work-order history (`fieldMoaResistanceDetail`, `agronomy.ts:604–700`).
- **Fixed-seed 365-day repeatability:** not demonstrated. No probe was run; therefore no claim is made that a dispatcher path reaches terminal state without harness faults.
- **Guard paths:** rejection paths leave state unchanged (stage 7); the plant-back gate is retraceable through its `enablingTool` and `waitUntil` when provenance exists — except the no-provenance case noted in HC-03.

## Separate verdicts

- **Technical support:** source wiring is present end to end (state, decay, gate, tool economics, settlement, observation, invariants) with the source defects HC-01 (zoned writer unreachable), HC-02 (product-blind writer), HC-03 (plant-back clock), HC-04 (observation gaps), HC-05 (no cash gate), HC-06 (catalog seam) and HC-07 (missing enablingTool).
- **Economic result:** not runtime-probed. Source arithmetic shows carryover is consequential at settlement (up to ~10–25 % of corn revenue at high carryover) and that the plant-back delay is the main lever; no entity profitability is established.

