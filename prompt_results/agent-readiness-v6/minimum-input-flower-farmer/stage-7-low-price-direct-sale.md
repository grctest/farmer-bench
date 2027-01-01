# Stage 7 — Low-price direct sale and margin comparison

**Prompt scope:** `sell_direct`/`sell_product` with `settledLotPriceCents` and `directPremiumPct`;
compare realised margin against a high-input baseline under the same seed, and verify caller-price
rejection, standing/capacity gates and one-time cash posting.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; not re-probed) |
| Ruleset id | `realism_v1` |
| Opening scenario | canonical `createOpeningState`: F-001 40 ac, cash 10,000,000c |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks / 1 crop year |

## End-to-end trace (complete)

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registration | `sell_direct` — domain `markets`, action `sell_direct`, phase `M/A/E`; `settle_florist_demand` — domain `markets`, phase `M/A/E`; `sell_product` is livestock/value-added gated (`LIVESTOCK_ONLY_TOOLS`, admitted only with value-added inventory/lines/batches, apiary, or a livestock-product lot) | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (L294, L499); `src/farmbench/tools/registry.ts#availableToolsForState` (L1117-1135); `src/farmbench/tools/registry/diversification.ts` (L655) | source-verified |
| Availability predicate | `sell_direct` has no domain prerequisite (always admitted in `M/A/E`); a flower-only farm therefore sells through `sell_direct` (not `sell_product`) | `registry.ts#availableToolsForState` | source-verified |
| Schema parity | `sell_direct` has no hand-written schema; the generated fallback covers `channel`, `buyer`, `buyerId`, `crop`, `cropId`, `quantity`, `qty`, `lotId` via `TOOL_ARG_KEYS_BY_NAME` + `COMMON_TOOL_ARG_KEYS`; caller price/grade keys are accepted, then echoed as `ignoredArgs` | `src/farmbench/tools/input-schema-fallbacks.ts` (L300, L1392-1520); `market-channels.ts` (L975-985) | source-verified |
| Handler — gates | `byproductSaleGate` → `buyerStandingBlock` (AUD-03 resolved: standing block before pricing) → `contractReviewBlock` → channel must be `direct`/`contract` → `crop_ids` → `requires_certification` → quantity > 0 → lot resolution (`gradeAccepted` / cull disposal) → **`flowerLotCoolingGate`** → lien → `assertLotSaleable` (ornamental exempted on a bunch channel) → `gradedLotSaleGate` → `finishedGoodSaleGate` → `lotSettlementGuard` | `market-channels.ts#sell_direct` (L505-1010) | source-verified |
| Capacity | per-channel daily cap aggregated over the day-scoped `channel:crop:unit:year:day` counters; refused as `CAPACITY_EXCEEDED` with `enablingTool: 'end_day'` | `market-channels.ts` (L1000-1075); `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` (L115), `#directSalesCounterKey` (L14) | source-verified |
| Standing | `getBuyerStanding` → `standing`; `directPremiumPct(headline, standing) = headline × (standing/100)`; standing updated by `directStandingDelta` after the sale | `direct-channels.ts#directPremiumPct` (L92), `#directStandingDelta` (L139) | source-verified |
| Price | `directSalePriceCents(base, premium, standing)` then `settledLotPriceCents({... grade, marketPriceCentsPerUnit: channelPrice instanceof ... })`, then certification premium; caller marks never reach the price (price/grade args go to `ignoredArgs`) | `direct-channels.ts#directSalePriceCents` (L99); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (L645) | source-verified |
| Settlement | `sellSpotLot` with `priceIsStateDerived = true`; consumes inventory via `consumeInventoryQuantity`, posts the ledger once, sets `cashCents` from the ledger balance; direct packing labour (2 min/bunch) debits `labor`/`cash` | `src/farmbench/engine/markets.ts#sellSpotLot` (L951); `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (L1036); `src/farmbench/engine/ledger.ts#postLedgerEntry` (L150) | source-verified |
| Outlet parity gap | `settle_specialty_contract` gates flower lots with the **farm-level** `flowerCoolingGate(state)` rather than `flowerLotCoolingGate(state, lot)` — a lot not in the cooler can settle there (MF-07) | `src/farmbench/tools/registry/markets-specialty.ts` (L1026) | source-verified |
| Scheduler / Night caller | n/a (synchronous mutation); `advancePostharvestNight` may write down a graded lot before it sells | `postharvest.ts#advancePostharvestNight` | source-verified |
| Persisted state & invariants | `marketSalePaths.directSales` day-scoped counters, `counterpartyStanding`; `recordBuyerSale`; inventory quantity reduced; `assertHistoryAndGradedLots` unique ids | `market-channels.ts` (L1420-1460); `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Observation / alert | `get_market_channels` / `get_market_report` read the same counters; `get_observation` carries the sales slice and flower margin view | `src/farmbench/tools/registry/quotes.ts` (L395); `observe.ts#buildObservation` | source-verified |
| Ledger / NAV | `sellSpotLot` posts `cash`/`revenue` once; NAV sees cash + remaining inventory | `markets.ts#sellSpotLot`; `scoring.ts#scoreFarmRun` (L1408) | source-verified |

## Flower price stack (source values)

| Channel | Premium | Daily cap | Accepted grades | Labour |
|---|---|---|---|---|
| `florist_direct` | +18% × standing | 2,400 bunches | `florist_a/b/c` | 2 min/bunch |
| `flower_cull` | −60% × standing | 900 bunches | `cull` only | 2 min/bunch |

Base reference for `cut_flowers` is 650c/bunch. Grade discounts (published ladder) are
florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65. With standing at 100 and `florist_a`, the
realised price is ≈ 650 × 1.18 = 767c; a `florist_c` bunch is ≈ 650 × 0.78 × 1.18 = 598c; a cull
bunch ≈ 650 × 0.35 × 0.4 = 91c. `source-verified` arithmetic only.

## Low-input vs high-input margin comparison (same seed, source-derived)

| Line | Low-input | High-input baseline | Delta |
|---|---|---|---|
| Seed (1 ac, 45,000 × 8c) | 360,000c | 360,000c | 0 |
| Flower cooler capital | 400,000c (mandatory) | 400,000c (mandatory) | 0 |
| Cooler operating (122-day Jun–Sep) | ≈ 208,620c | ≈ 208,620c | 0 |
| N fertilizer 130 lb/ac @ 55c | 0 | 7,150c | +7,150c |
| Spray passes (1 insecticide + 1 herbicide) | 0 | 7,175c | +7,175c |
| Hand-cut custom crew, 4 cuts @ 48,000c/ac | 192,000c | 192,000c | 0 |
| `flower_grading` bench (optional) | 0 or 350,000c | 350,000c | — |

The high-input incremental spend is ≈ **14,325c/acre (~1.0% of the mandatory stack)** for at most one
grade band (8–22% price). Whether that trade pays depends on the realised yield/quality response,
which was not executed — so the direction is **plausible but unverified**, and the *cost-minimising*
lever the persona is built around moves very little money.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Caller price/grade rejected and echoed | yes — `ignoredArgs`, `priceIsStateDerived` | source-verified |
| Standing gate before pricing | yes — `buyerStandingBlock` (AUD-03 resolved) | source-verified |
| Capacity gate | yes — `CAPACITY_EXCEEDED`, `end_day` | source-verified |
| Cull outlet accepts cull bunches | yes — `flower_cull` (MF-06 resolved) | source-verified |
| One-time cash posting | yes — single `sellSpotLot` ledger post + inventory consumption | source-verified |
| Every outlet uses the same cooler gate | **no** — specialty uses farm-level gate (MF-07) | source-verified |
| Realised margin vs high-input baseline | not executed; source arithmetic only | source-verified arithmetic |
| Runtime reachability (seed 1) | **not re-probed** | — |

## Status

### Current status (post-remediation)

- **Functional.** Direct and specialty sale outlets enforce the same lot-level holding gate; ambient
  lots sell after the no-cooler path, while unheld/failed cooler lots remain refused.

### Pre-remediation snapshot (2026-12-29)

- Evidence class: `source-verified` only.
- Runtime probe: not performed.
- Outcome: **functionally supported once a cooler exists** — pricing, gates and one-time posting are
  complete; the only sale-path defect is the specialty outlet's weaker cooler gate (MF-07).
