# Structure-land-sale farmer — agentic readiness audit (v2, re-run on current source)

**Lens.** No dedicated structure sale tool (stale) and land sales blocked under a growing crop. Scope is land-and-structure realization only.

**Evidence legend.** `[SV]` source-verified by direct read and live-caller chain. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed artifact (`docs/reference/scripted-year-baseline.json`). No live model provider was invoked.

## Verdict

**Ready with minor observation/gain-timing gaps.** The stale "no structure sale tool" finding is **fixed**: `sell_structure` is registered, settled and runtime-probed (cash +761,000c; caller price and transport echoed as ignored). `sell_land` is engine-quoted, caller prices ignored, and a growing crop produces an explicit `PRECONDITION_FAILED` with `terminate_crop`/`harvest_field` hints. `parcelCapitalGainCents` and `parcelClosingCostsCents` are live in the settlement posting. Remaining gaps: no structure/land sale slice in `buildObservation`, and same-season buys realize zero capital gain because `revaluedLandQuoteCents` returns book at year index 0.

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/land-water.md#Parcels and ownership`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-plumbing.md#Structure sale and build tools`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/agent-readiness.md#Sales and valuation prompts`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | No structure/land sale opportunity in seed-1 sales slice. |
| 2. Structure sale | [stage-2-structure-sale.md](stage-2-structure-sale.md) | `sell_structure` exists, registered and settled — stale gap FIXED. |
| 3. Land sale tool | [stage-3-land-sale-tool.md](stage-3-land-sale-tool.md) | `sell_land` reachable; caller prices ignored. |
| 4. Growing-crop block | [stage-4-growing-crop-block.md](stage-4-growing-crop-block.md) | Explicit rejection with enabling tools. |
| 5. Gain and costs | [stage-5-gain-and-costs.md](stage-5-gain-and-costs.md) | Both helpers live; same-season gain is zero by design. |
| 6. NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | Structures bucket realizable through `sell_structure`. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Balanced cash/land/gain/cost posting. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Probe + proxy lens delta. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-02. |

## Cross-cutting source facts

- `sell_structure`: `tools/registry/structures.ts:131-464` (order 46.6, machinery domain), spread into `TOOL_REGISTRY` at `tools/registry.ts:95,134`; occupancy gate `:49-117`, gross `:120-127`, settlement `:193-198`, ignored args `:189-192`.
- `sell_land`: `tools/registry/leases.ts:739-910+` (order 29.2), growing-crop block `:785-812`, quote `:823-848`, gain/costs/net `:861-898`.
- `parcel-transfers.ts`: `parcelClosingCostsCents:65`, `parcelCapitalGainCents:74`, `parcelCostBasisCents:93`, `revaluedLandQuoteCents:53-62`, `parcelSaleNetCashCents:129`.
- `collectRawSums` structures bucket: `engine/scoring.ts:559-565` using `structureNavBasisCents` (`:276`).
- Observation: `engine/observe-views.ts:1141-1145` publishes `enablingTool:'sell_land'` with `parcelSaleNetCashCents` quote.
