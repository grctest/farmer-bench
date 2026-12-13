# 51 - The structure-land-sale farmer

Narrow sales lens: **structure and land realization, including the growing-crop block**. This audit traces whether an agent can sell a farm structure and an owned parcel through the public tool surface, whether a parcel under a growing crop is rejected explicitly, and whether gain/closing costs reach cash and NAV.

## Verdict

**PASS WITH FINDINGS** - both outlets are live: `sell_structure` exists and is dispatched, and `sell_land` settles with engine quote, closing costs and capital gain. The prompt's premise that no structure sale tool exists is stale. Three Low bookkeeping/observability issues remain.

- Technical result: `sell_structure` prices from the condition-scaled resale basis, nets 3% + transport, removes the structure and clears dependent seams; `sell_land` blocks a live annual crop stand with `CROP_STAND_BLOCKS_SALE` and posts sale, closing costs, mortgage payoff and gain.
- Economic result: **not established** - no dispatcher probe or fixed-seed year was authorized. Runtime not re-probed.

## Resolved premise

- A dedicated structure sale tool exists: `sell_structure` in `src/farmbench/tools/registry/structures.ts:176-345`, registered through `structuresToolEntries` (`src/farmbench/tools/registry.ts:100,143`).
- `sell_land` exists in `src/farmbench/tools/registry/leases.ts:1062-1300`.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Structure sale | [stage-2-structure-sale.md](stage-2-structure-sale.md) |
| 3 Land sale tool | [stage-3-land-sale-tool.md](stage-3-land-sale-tool.md) |
| 4 Growing-crop block | [stage-4-growing-crop-block.md](stage-4-growing-crop-block.md) |
| 5 Gain and costs | [stage-5-gain-and-costs.md](stage-5-gain-and-costs.md) |
| 6 NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) |
| 7 Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

## Design docs used

`lat.md/land-water.md`, `lat.md/machinery-labor.md` (structure/fixed asset resale), `lat.md/scoring.md` (structures bucket), `README.md`.
