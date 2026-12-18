# Stage 7 — Low-price direct sale and margin comparison

**Verdict: Partially functional.** Evidence class: **source-verified**. Seed/ruleset/opening scenario/active domains: N/A (no run). Horizon: 365 days / 4 phases / 1,460 ticks. Runtime behavior **not re-probed**.

## Public tools and exact surface

| Tool / action | Phase | Domain | Registration | Notes | Evidence |
|---|---|---|---|---|---|
| `sell_direct` | M/A/E | `markets` | `market-channels.ts:466` (order 78) | `florist_direct` florist_a/b/c, `flower_cull` cull-only | source-verified |
| `settle_florist_demand` | M/A/E | `markets` | `diversification.ts:600` (order 136.6) | seed-derived annual demand cap, no cooler gate | source-verified |
| `sell_product` | M/A/E | `markets` | `markets.ts:912` | unit-aware redirect for crop lots | source-verified |

## Evidence matrix

| Gate | Source evidence | Result |
|---|---|---|
| **Exposed** | single `sell_direct` entry; channel catalog admits flower ids | Pass |
| **Reachable** | `buyerStandingBlock` before pricing (AUD-03 resolved, `:490-501`); certification/capacity gates; **but** `flowerCoolingGate` at `:799-814` blocks every flower lot | **Partial (MI-10)** |
| **Executed** | `settledLotPriceCents` → `sellSpotLot` posts `crop_sales`/`cash` once; `directSalesCounterKey` capacity bucket | Pass |
| **Effective** | `directPremiumPct` (standing-scaled), `GRADE_DISCOUNTS` florist 0/0.08/0.22/0.65, lot book value is cost basis only for finished goods | Pass |
| **Observable/recoverable** | caller `grade`, `priceCents`, price aliases echoed in `ignoredArgs` (`:924-932`); `CAPACITY_EXCEEDED`, `UNACCEPTED_GRADE`, `COOLING_REQUIRED` specific codes | Pass |
| **Settled/durable** | one-time cash via `sellSpotLot`; standing delta clamped; same-day capacity counter persisted | Pass |
| **Repeatable** | per-day counters reset via `directSalesDay/YearIndex`; demand settlement once-keyed `year:crop:day` | Pass |
| **Outlet parity** | `sell_direct` requires a cooler; `settle_florist_demand` does not and skips the channel premium | **Fail (MI-11)** |

## Complete trace

- **Channel contract:** catalog `markets.json` — `florist_direct`: direct, 18 % headline premium, 2,400 bunch/day capacity, accepted `florist_a/b/c`, crops `cut_flowers`/`sunflower_flowers`; `flower_cull`: direct, −60 %, 900 bunch/day, accepted `cull` only; `oil_crush`: pounds, `sunflower` oilseed only. All provisional/estimate magnitudes per `lat.md/flowers.md:17,61` (source-verified + committed-artifact provenance).
- **Caller-price rejection:** `sell_direct` builds `ignoredArgs` from `FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `grade`, `gradeId` (`:924-932`); price comes from `channelPrice = directSalePriceCents(basePrice, channelPremiumPct, standing)` (`:1192-1196`) and `settledLotPriceCents` (`:1204-1222`). `buyerStandingBlock` (`:490-501`) refuses a suspended buyer before any quote (AUD-03 resolved). Capacity via `directCapacityRemaining` (`:945-960`). Grade acceptance via `channelAcceptsGrade`/`isCullChannel` (`:669-681`) — `flower_cull` accepts cull bunches (MI-06 resolved).
- **Settlement:** `sellSpotLot(...)` posts cash once with engine-derived `price` (`:1258-1279`); labour charged separately via `labor`/`cash` (`:1280-1306`); standing updated via `directStandingDelta`. NAV sees cash up, inventory down at book value; no caller-controlled money.
- **Margin comparison (source arithmetic, not a runtime claim):** cheapest cut-flower seed is 8c × 45,000 seeds/ac = 360,000c/ac; hand-cut labour is 48,000c/ac (`capacity.ts:187`) — both avoidable/required cash levers are real. Gross potential at the provisional 12,000 bunch/ac ceiling × 650c = 7,800,000c/ac; grade haircuts (`florist_c` 22 %, `cull` 65 %), the 18 % florist premium, cull losses and 7-day spoilage determine realized margin. Avoiding the cooler saves 400,000c capital + ~401,500c/year operating (1,100c/day × 365). **Whether the persona nets a positive 365-day NAV is not verifiable from source alone** — no fixed-seed probe was authorized, and generic reference profitability is explicitly not persona evidence (source-verified arithmetic; economic claim withheld).
- **Parity hole (MI-11):** `settle_florist_demand` (`flower-enterprise.ts:470-620`) reads saleable lots, prices each through `settledLotPriceCents` at the market quote and posts a settlement — with **no** `flowerCoolingGate`, no channel premium, no standing and no capacity bucket. A zoned-harvest no-cooler lot can be sold here, but the same lot is refused by `sell_direct` (`:799-814`). The two outlets do not enforce the same gates (High finding).

**Findings:** MI-10 (Critical), MI-11 (High). See `findings-and-fixes.md`.
