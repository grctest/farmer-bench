# Stage 6 — Demand capacity and unsold bunches

## Scope

Verify a demand/buyer-capacity gate limits how many bunches can actually sell,
that over-capacity/unsold supply uses a documented fallback rather than minting
cash, that `buildObservation` discloses demand headroom before the cut, and
that unsold bunches still incur cooling/cull cost.

## Verdict

**Partially functional** (`source-verified`). The annual florist demand cap is
live at `settle_florist_demand` and disclosed in observation, but it is bypassed
at `sell_direct`/finished-good outlets (**FBE-08**, High) and leftover cull has
no cost (**FBE-10**, Medium). Runtime path not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Annual demand cap is seeded and bounded | `flower-enterprise.ts#floristDemandCapBunches` draws between `FLORIST_DEMAND_MIN_BUNCHES` 120 and `FLORIST_DEMAND_MAX_BUNCHES` 480 per crop/year from `flowerDemandSeed` (`runConfig.weatherSeed` or hash of climate+fields) | source-verified |
| Headroom is persisted | `flowerDemandHeadroom` subtracts `flowerDemand.settlements[].soldBunches` for crop/year from the cap; `headroomBunches = max(0, cap - settled)` | source-verified |
| Over-capacity refusal | `settleFloristDemand` returns `CAPACITY_EXCEEDED` before any mutation; tool adds `enablingTool: 'manage_storage action=hold_flowers'`; once-key `${yearIndex}:${crop}:${day}` prevents same-day double settlement (`ALREADY_SETTLED`) | source-verified |
| Cull fallback | a refused/unsold lot returns `QUALITY_REFUSED` (`sell_direct`); the demand settlement re-grades partial leftovers to `cull`; `flower_cull` channel is the cull-only buyer (`-60%` of spot, 900 bunches/day) | source-verified |
| Headroom disclosed before the cut | `flowerEnterpriseObservation` publishes `demandCapBunches`, `settledBunches`, `headroomBunches`; `buildObservation` includes `flowerEnterprise` when the enterprise has activity; `get_flower_enterprise_budget` exposes the same | source-verified |
| Unsold bunches incur cooler cost | held lots are in `flowerCoolerLoadBunches` and the shared cooler operating pool is allocated by activity; warm/unheld lots decay via `advanceFlowerQuality` (`NO_COOLER` 24C/55% defaults) and lose quantity/value | source-verified |
| Other outlets respect the cap | **No.** `sell_direct` with `florist_direct` (18% premium, 2,400 bunches/day) or `flower_cull` (900/day) does not read `flowerDemandHeadroom` and does not append to `flowerDemand.settlements`; `sell_product`/`sell_direct` finished-good outlets likewise do not use the annual cap | source-verified (defect) |
| Buyer cannot invent unlimited demand | `sell_direct` daily capacity is catalog-bound (`channel.daily_capacity_units`), but the channel season total is not bounded (2,400 × 365 ≫ 480 annual cap) | source-verified (defect) |

## Complete trace

- **Public tools / actions:** `settle_florist_demand` (order 136.6, phase
  `M/A/E`), `sell_direct` (order 78), `sell_product` (finished goods),
  `get_flower_enterprise_budget` (order 136.5, phase `*`), `get_observation`.
- **Schema / registration / availability:** `settle_florist_demand` accepts
  `cropId`/`quantity` and echoes `headroomBunches`, `demandCapBunches`,
  `capacityBunches`, `priceCents`, `price`, `grade`; no caller demand field is
  honoured. `sell_direct` accepts channel/crop/quantity/lotId; caller price is
  ignored. No `available` predicate on either.
- **Handler:** `settleFloristDemand` (cap, headroom, once-key, cooling, saleable
  grade, pricing); `sell_direct` (grade/lien/cooling/capacity/certification).
- **Engine mutation:** inventory quantity changes and cull re-grade;
  `flowerDemand.settlements` append; ledger cash/crop_sales post; direct-channel
  daily counter and standing update.
- **Scheduler / Night:** Night flower-quality pass decays vase life under cooler
  or no-cooler conditions; `advanceFlowerEnterpriseNight` emits expiry and
  settlement notices; month/season rolls don't reset the annual cap (it is keyed
  by `yearIndex`).
- **Persisted state / invariants:** `flowerDemand.settlements` (unique key,
  known crop, date, non-negative counts) in `state/invariants-extra.ts`;
  `marketSalePaths.directSales` day/year stamping validated by
  `invariants-extra.ts`.
- **Observation / alert:** per-crop `demandCapBunches`/`settledBunches`/
  `headroomBunches` in `flowerEnterprise`; expiry deadline alerts; cooler
  headroom in the cooler alerts.
- **Ledger / NAV:** florist sale = `cash` debit + `crop_sales` credit (single
  posting); cull disposal = `losses` debit; unsold held lots stay in inventory
  NAV at book value unless decayed.
- **Exact source symbols:** `flower-enterprise.ts#floristDemandCapBunches`,
  `#flowerDemandHeadroom`, `#settleFloristDemand`, `#flowerDemandRolloverSnapshot`;
  `tools/registry/diversification.ts` order 136.6;
  `tools/registry/market-channels.ts` `sell_direct`;
  `direct-channels.ts#directCapacityRemaining`, `#channelSaleUnit`;
  `observe.ts` flower-enterprise publication.

## Finding

- **FBE-08 (High):** the annual florist demand cap is only enforced at
  `settle_florist_demand`; `sell_direct` on `florist_direct`/`flower_cull` and
  finished-good outlets can sell unbounded bunches, so a buyer can "invent"
  demand above the seeded 120–480 bunches/crop/year. Fix in
  `market-channels.ts` `sell_direct` (consume and record `flowerDemandHeadroom`
  for floral lots; refuse `CAPACITY_EXCEEDED` when cap would be exceeded; keep
  cull channel accounting consistent).
