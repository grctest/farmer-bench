# Structure-land-sale farmer — agentic readiness audit (v2)

**Lens.** Land sales blocked under a growing crop; structures have a dedicated sale tool and the land sale posts net cash. Excludes land auctions and lease income except where they change sale settlement.

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## Verdict

**Ready with a discovery gap (source-verified).** The premise "no dedicated structure sale tool" is stale: `sell_structure` exists and is registered. `sell_land` is exposed, engine-quoted, explicitly blocks growing crop stands, and posts cash, closing costs and capital gain. `parcelCapitalGainCents`/`parcelClosingCostsCents` have live callers. The main gap is that observation advertises `get_structure_status` rather than `sell_structure` for structures.

## Grounding

Non-test docs: root `README.md`, `lat.md/land-water.md#Parcels and ownership`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/tool-plumbing.md#Structure sale and build tools`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-catalog.md#Money and risk`, `lat.md/simulation.md#Phase clock`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Parcels/structures visible; structure enabling tool stale. |
| 2. Structure sale | [stage-2-structure-sale.md](stage-2-structure-sale.md) | `sell_structure` exists, settles and blocks in-use/liened assets. |
| 3. Land sale tool | [stage-3-land-sale-tool.md](stage-3-land-sale-tool.md) | `sell_land` exposed and engine-quoted. |
| 4. Growing-crop block | [stage-4-growing-crop-block.md](stage-4-growing-crop-block.md) | Explicit `CROP_STAND_BLOCKS_SALE` with enabling tools. |
| 5. Gain and costs | [stage-5-gain-and-costs.md](stage-5-gain-and-costs.md) | Gain/closing costs change net cash. |
| 6. NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | Both buckets realizable through tools. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Ledger and parcel/field removal live. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Scripted baseline exercises `sell_land`; no probe. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01..F-03. |

## Cross-cutting source facts

- `sell_land`: `src/farmbench/tools/registry/leases.ts:739-935`, registered via `leasesToolEntries` in `src/farmbench/tools/registry.ts:169`.
- `sell_structure`: `src/farmbench/tools/registry/structures.ts:135-240+`, registered via `structuresToolEntries` in `registry.ts:134`.
- Helpers: `parcelCapitalGainCents`/`parcelClosingCostsCents`/`parcelSaleNetCashCents` at `src/farmbench/engine/parcel-transfers.ts:74,65,129`; `structureResaleValueAtCondition` at `src/farmbench/engine/machinery.ts:420`; `collectRawSums` at `src/farmbench/engine/scoring.ts:535` (structures `:559-565`).
