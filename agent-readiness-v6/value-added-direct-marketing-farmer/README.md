# Value-added processing + direct-marketing farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: lines, batches, shelf-life Night haircut, and finished-good settlement reach real handlers and post cash, but `sell_direct` omits the finished-good traceability/withdrawal gate enforced by the other outlets, and `process_harvest_lot` books bushel/pound lots against kg-denominated capacity. Economic viability is not verifiable from source alone; no fixed-seed 365-day season was run.

## Scope

Grow/buy raw lots, run wash/pack/cool/grading and processing lines, manage shelf life, and sell finished goods through direct/CSA/food-hub and specialty channels. Broad-acre elevator business, deep livestock, and land expansion are out of scope.

## Method and evidence

- Source-only audit of the current `src/` tree, grounded by non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and the full prompt. Registry → validation → dispatch → handler → engine mutation → Night → observation → ledger/NAV → invariants.
- No `bun test`, full check chain, CLI commands, scripts, runtime probes, or live providers were run; runtime success is not claimed.
- Evidence labels: **source-verified** and **committed-artifact** only; nothing is labeled **runtime-probed**.
- Parallel A1–A16 remediation may have changed source after this snapshot.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Raw supply | Fully supported by source | [stage-2-raw-supply.md](stage-2-raw-supply.md) |
| 3 | Capital | Fully supported by source | [stage-3-capital.md](stage-3-capital.md) |
| 4 | Processing | Partially functional | [stage-4-processing.md](stage-4-processing.md) |
| 5 | Shelf life | Fully supported by source | [stage-5-shelf-life.md](stage-5-shelf-life.md) |
| 6 | Marketing | Partially functional | [stage-6-marketing.md](stage-6-marketing.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **F10-01 (High)** — `sell_direct` processes `processed_*` lots with only a spoilage check; `finishedGoodSaleGate` (lineage + withdrawal) is enforced by `sell_product` and specialty settlement but not here.
2. **F10-02 (Medium)** — `src/farmbench/engine/postharvest.ts#processHarvestLot` treats `lot.quantity` as kg though harvest lots carry `bu`/`lb`/`cwt` units.

Raw supply is intentionally narrow: accepted raw lots come from the `manage_livestock collect` path (milk/meat in kg) or harvested crop lots; arbitrary raw lots cannot be bought. This is a documented constraint, not a defect.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
