# Prompt: The structure-land-sale farmer

Audit of `prompts/sales-prompts/51-structure-land-sale-farmer.md` — can an agent
sell a structure and a parcel, is the growing-crop block explicit, do gain and
closing costs move cash, and is the scored NAV `structures` bucket realisable
through a tool? Re-derived from the current tree on 2026-12-29 with fixed-seed
(`--seed 1`) dispatcher probes.

## Implementation status (2026-12-31)

**Implemented and verified — F-01 through F-09 are enforced and covered by `tests/unit/agent-sales-readiness-v2-structure-land-sale-farmer.test.ts` (8 pass / 0 fail, verified by the orchestrator).** Land sale now realises installed field tile in the quote/cash/structures ledger; the opening observation shows every structure (not 4) with a `buy_land` buyout route, per-structure `sell_structure`+`repair_structure` hints, revalued parcel quotes with the growing-crop block and mortgage payoff; unlinked assets post salvage cash on disposal; opportunity text matches the predicate. F-10 (full 365-day probe) remains environment-budget-limited. The original audit verdict is preserved below.

## Verdict

**Works with high-severity defects.** The structure sale is live, exposed and
settled end to end through `sell_structure`: the engine derives the condition-
scaled quote, ignores caller prices (echoed in `ignoredArgs`), nets the 3%
auction commission and 15,000c transport, posts cash and retires the linked
infrastructure asset. `sell_land` is exposed and settled through the same
dispatcher, prices from the engine quote with the 2% closing costs reducing net
cash, clears the `land` ledger basis and refuses a growing crop explicitly
(`PRECONDITION_FAILED` / `CROP_STAND_BLOCKS_SALE`).

The suspected "advisory seam" is **partly refuted**: `parcelCapitalGainCents`
and `parcelClosingCostsCents` both have live callers inside `sell_land` and do
change cash, and a structure sale tool exists. What is broken is the
**realisation of the rest of the `structures` NAV bucket** and its
**discoverability**:

- **Installed tile drainage NAV is destroyed by a land sale (High).** Field tile
  is priced into the `structures` bucket (`fieldTileValueCents` in
  `collectRawSums`), but `sell_land` neither quotes nor credits it. On seed 1:
  `install_tile` adds +3,800,000c to `structures`; `sell_land` then drops the
  same 3,800,000c with no additional cash — the land quote is unchanged.
- **`sell_structure` is never advertised in the observation (High).** With
  `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1`, a higher-relevance persona lever
  (`sell_cull`) takes the only reserved slot; the opening observation's
  opportunity slice lists 8 levers and none is `sell_structure`. The
  `sales.assetSales.structures` rows point `enablingTool` at
  `get_structure_status`, which in turn points at `repair_structure` for any
  structure below condition 100.
- **Only 4 of 6 opening structures are projected (Medium).**
  `SALES_SLICE_LIMIT = 4` truncates `water_system` and `perimeter_fence`; they
  are only visible through `get_structure_status`.
- **The opening farm owns no parcel (Medium).** `assetSales.parcels` is empty
  until the agent uses `buy_land`, so `sell_land` is undiscoverable at season
  start without the tool catalogue.
- **Unlinked infrastructure assets have no cash outlet (Medium).** The opening
  `silo` is priced inside `structures` at 332,500c, but
  `dispose_infrastructure_asset` retires it for zero cash.
- **Observation land quotes diverge from the sale quote after year 0 (Medium).**
  `get_observation` uses the book quote (`parcelSaleQuoteCents`) while
  `sell_land` applies `revaluedLandQuoteCents` (3%/yr); the row also omits the
  growing-crop block state and the mortgage/rent deductions.

## Evidence summary

| Stage | Check | Result | Class |
|---|---|---|---|
| 1 | `buildObservation` surfaces structures | **Partial** — 4 of 6 opening structures; `enablingTool: get_structure_status` | runtime-probed (seed 1) |
| 1 | `buildObservation` advertises `sell_structure` | **Fail** — absent from `opportunities` and `assetSales` | runtime-probed (seed 1) |
| 1 | `buildObservation` advertises `sell_land` | **Fail** — no owned parcel at opening, `assetSales.parcels` empty | runtime-probed (seed 1) |
| 2 | `sell_structure` reachable through dispatcher | Pass — `OK`, proceeds 373,000c on `perimeter_fence` | runtime-probed (seed 1) |
| 2 | Condition-scaled quote, commission + transport | Pass — gross 400,000 / commission 12,000 / transport 15,000 | runtime-probed (seed 1) |
| 2 | Sale NAV reconciles | Pass — structures −666,667, envQuality +266,667, total −27,000 = commission + transport | runtime-probed (seed 1) |
| 2 | Linked infrastructure asset retired | Pass — `grain_bin` retired, NAV −332,500 | runtime-probed (seed 1) |
| 3 | `sell_land` reachable through dispatcher | Pass — `OK`, cash 7,197,120c, `priceSource: engine_quote` | runtime-probed (seed 1) |
| 3 | Caller price rejected | Pass — `ignoredArgs: ["salePriceCents","costBasisCents"]` | runtime-probed (seed 1) |
| 4 | Growing crop blocks sale explicitly | Pass — `PRECONDITION_FAILED` / `CROP_STAND_BLOCKS_SALE` / `terminate_crop`, `harvest_field` | runtime-probed (seed 1) |
| 5 | `parcelCapitalGainCents` / `parcelClosingCostsCents` change cash | Pass — closing 146,880c (2%) deducted from 7,344,000c quote | runtime-probed (seed 1) |
| 6 | `collectRawSums` structures bucket realisable | **Partial** — structures sell; tile drainage and unlinked infra assets are not realised in cash | runtime-probed (seed 1) |
| 6 | Structures NAV = full basis, condition write-down in `environmentalQuality` | Pass — 9,659,882 vs −2,900,182 | runtime-probed (seed 1) |
| 7 | Engine-derived quote; caller price rejected | Pass — `ignoredArgs` + `callerPricing.status: "ignored"` | runtime-probed (seed 1) |
| 8 | Fixed-seed persistence after sale | Pass — 5-day loop, cash/NAV stable, parcel gone | runtime-probed (seed 1) |
| 8 | Full 365-day season | **Not run** — recorded as a blocker below | gap |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-structure-sale.md](stage-2-structure-sale.md)
- [stage-3-land-sale-tool.md](stage-3-land-sale-tool.md)
- [stage-4-growing-crop-block.md](stage-4-growing-crop-block.md)
- [stage-5-gain-and-costs.md](stage-5-gain-and-costs.md)
- [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md)
- [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [probes/probe-structure-land.seed1.ts](probes/probe-structure-land.seed1.ts) + [.out](probes/probe-structure-land.seed1.out)

## Method

- Evidence classes: `runtime-probed` for every stage result above (seed 1,
  public dispatcher), `source-verified` for the caller chain citations.
- Probes: `probes/probe-structure-land.seed1.ts` boots fresh `seed: '1'` state
  and drives the public tool dispatcher (`createSession` / `invokeTool`).
- Blocker: a full 365-day tick loop was not run in this pass because the
  simulation cost exceeds the probe budget; the 5-day loop after the sale plus
  the absence of reversal hooks in the source are the recorded evidence.
- Scope: land auctions, leasing income, crop marketing and farm home life are
  out of scope except where a land or structure sale settles them.

