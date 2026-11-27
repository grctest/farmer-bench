# The structure-land-sale farmer — agentic readiness audit (v2)

This is an original v2 audit of whether an agent can realize fixed structures and an owned parcel through the public 365-day tool surface: find a structure to sell, sell it, sell land subject to the growing-crop block, and reconcile gain, closing costs and proceeds to cash and NAV. The persona starts with six structures and one **leased** parcel, so a buy must precede any land sale. Every mechanic was re-derived from current source; v1 was used only as a checklist, not as evidence. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and non-test topic docs: [[lat.md/land-water#Parcels and ownership]], [[lat.md/machinery-labor]], [[lat.md/scoring#NAV and outcomes]], plus core [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog#Tool catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness#Sales and valuation prompts]], [[lat.md/simulation#Phase clock]]. Test/cache, `plans/` and `deferred/` docs were excluded.
- Traced every section-4 symbol to its definition and **all** callers in `src/` and `tests/`: `sell_land`/`buy_land` (`leases.ts`), `parcelCapitalGainCents`/`parcelClosingCostsCents` (`parcel-transfers.ts`), `collectRawSums` (`scoring.ts`), `buildObservation` (`observe.ts` + `observe-views.ts`), `input-schema-fallbacks.*`, plus the new `structures.ts` sale group, dispatcher registration, ledger posting, NAV folding and the committed sales-mechanic scenario.
- The intended fixed-seed (`--seed 1`) probe could **not** be reproduced: `bun` intermittently failed with `EIO reading ".../src/farmbench/cli.ts"` and `Input/output error` on the binary itself. No probe output was fabricated. Evidence is source-verified plus committed artifact `docs/reference/scripted-year-baseline.json`; the limitation is F-10.

## Verdict

**Partially ready.** Most v1 blockers are now genuinely fixed — a real `sell_structure` tool exists and settles cash; `sell_land` uses an engine quote, ignores caller price/basis, posts the helper-computed gain and sale closing costs, and its crop block is narrowed with recovery affordances. The single most important remaining gap is that **no committed runtime scenario ever calls `sell_structure`**, and the agent-facing surfaces that should point at it do not: the `sell_structure` profit opportunity advertises `tool: 'sell_land'`, `get_structure_status` still advertises only `repair_structure`, and the observation sales slice caps structures at four of the six starting assets. Land proceeds are also a static book quote (2% closing makes the committed land-sale scenario NAV-negative), and the seed-1 reference year is unprofitable.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Parcels/structures/crops surface in `sales.assetSales`, but only 4 of 6 structures and no sale-blocked reason. |
| 2. Structure sale | [stage-2-structure-sale.md](stage-2-structure-sale.md) | `sell_structure` now exists and settles real cash; status/opportunity surfaces still misdirect. |
| 3. Land sale tool | [stage-3-land-sale-tool.md](stage-3-land-sale-tool.md) | `sell_land` exposed, reachable and engine-quoted; owned parcels only. |
| 4. Growing-crop block | [stage-4-growing-crop-block.md](stage-4-growing-crop-block.md) | Narrowed to live stands with `terminate_crop`/`harvest_field` affordances. |
| 5. Gain and costs | [stage-5-gain-and-costs.md](stage-5-gain-and-costs.md) | Helper gain is now the posted gain; 2% closing debits cash on both buy and sell. |
| 6. NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | Structures sum plus a real condition write-down; now realizable via `sell_structure`. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Balanced cash/structures/gain-or-loss ledger; caller prices explicitly ignored. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | `structure_land_sale` scenario proves land cash only; no structure sale and seed 1 is unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]).
- Opening state: six structures totalling 6,500,000 cents (`src/farmbench/engine/scenario.ts:59-108`) and one **leased** parcel (`scenario.ts:334-339`); `sell_land` requires `tenure === 'owned'` (`src/farmbench/tools/registry/leases.ts:367-373`), so a buy must come first.
- `leasesToolEntries` is spread into the registry at `src/farmbench/tools/registry.ts:154`; `structuresToolEntries` at `registry.ts:82,121`; `sell_land` is `order: 29.2` (`leases.ts:335`) and `sell_structure` is `order: 46.6` (`structures.ts:61`). [[lat.md/tool-domains#Registry groups]]
- `parcelSaleQuoteCents` returns recorded `marketValueCents` (set to purchase price + closing in `buy_land`, `leases.ts:251-252,302`) and otherwise falls back to catalog price + closing (`src/farmbench/engine/parcel-transfers.ts:80-89`) — a book mark, not a live land market revaluation. [[lat.md/land-water#Parcels and ownership]]
- `collectRawSums` structures bucket (`src/farmbench/engine/scoring.ts:388-391`) feeds both NAV bases; `environmentalQualityBreakdown` applies a real structure-condition write-down (`scoring.ts:273-282,351-355`), and forced liquidation haircuts are at `scoring.ts:562`. [[lat.md/scoring#NAV and outcomes]]
- `buildObservation` publishes `sales.assetSales` from `buildSalesObservationSlices` (`src/farmbench/engine/observe.ts:1179-1249`; `observe-views.ts:781-825`), with parcels carrying quote/basis/net-cash/`enablingTool: 'sell_land'` and structures carrying resale/condition/`enablingTool: 'get_structure_status'`. The slice limit is 4 (`observe-views.ts:206`).
- The `sell_structure` profit opportunity exists (`src/farmbench/engine/profit-opportunities.ts:314-319`) but its `tool` is `'sell_land'`; availability/relevance at `:465-471,651-654`.
- Artifact: `docs/reference/scripted-year-baseline.json` mechanic scenario `structure_land_sale` (seed 1) records opening/terminal NAV 26,134,000/26,034,000, profit −100,000, `targetValueFlowCents` 4,900,000, only `sell_land` in `toolCodes`. The top-level seed-1 reference is unprofitable (−470,673 cents). Note the docs quote stale −478,835 / +945,707 / +1,469,650 (`README.md:3`, [[lat.md/validity-evidence#Baselines]]) versus the committed JSON's −470,673 / +883,993 / +1,511,275.
