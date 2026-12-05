# Honey farmer (apiary only) — source audit (v6)

**Overall verdict: Partially functional. Technical support: Partially functional (source-verified, with High defects). Economic viability: Not verifiable.**
Evidence: **source-verified** paths; **committed-artifact** reference baseline (mixed driver, not apiary); **historical** HNY-01..05. **Runtime NOT re-probed.** Proposed probes: seed `1`, standard ruleset, apiary-only opening, 365-day horizon.

| Stage | Doc | Verdict (source) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Pass |
| 2 Establishment | [02-establishment.md](02-establishment.md) | Pass |
| 3 Colony management | [03-colony-management.md](03-colony-management.md) | Pass w/ extraction gate defect (HNY-V6-03) |
| 4 Pollination | [04-pollination.md](04-pollination.md) | Pass source path |
| 5 Harvest | [05-harvest.md](05-harvest.md) | **Partial — HNY-V6-01 wage, HNY-V6-02 repeat/capacity + CAPACITY_EXCEEDED mutation** |
| 6 Sale and profit | [06-sale-and-profit.md](06-sale-and-profit.md) | Mechanism pass; **economic Not verifiable** (HNY-01) |

Historical re-check: HNY-02 — **partially resolved**: extraction returns `mintsLot:false` + enabling harvest (`registry-livestock-bees-actions.ts:1443-1444,1498-1499`) but is **not Evening-gated** in current source (HNY-V6-03). HNY-04 — resolved: `choreCapacityBound`/`maxColonies` published (`registry-livestock-bees.ts:100,285-291`). HNY-05 — source-present via contract `settlementKind` set at Night settlement (`bees.ts:1646,1696`) and returned raw by `inspect_contracts` (`registry-apiary-contracts.ts:229-235`); handler itself does not annotate kind. HNY-03 — action aliases `grade`/`honey_grade`, `standing`/`buyer_standing` **now dispatch** (`registry-livestock-bees.ts:254,269`); residual Low is standing-counter persistence (HNY-V6-05). HNY-01 — **still open economically**.
