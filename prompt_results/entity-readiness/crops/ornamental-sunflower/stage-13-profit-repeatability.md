# Stage 13 — Profit, invariants and repeatability

Evidence class: **source-verified static + not verifiable at runtime**. Gates E/R/X/F/O/S pass statically; P **not verifiable**.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | budget, NAV, inventory, ledger and status tools exposed |
| Reachable | pass | cost stack and enabling tools reachable |
| Executed | pass (static) | ledger postings and work-order completions are live handlers |
| Effective | pass (static) | cash/inventory/NAV move on real settlement |
| Observable/recoverable | pass | `get_flower_enterprise_budget`, `get_finance`, `get_nav_breakdown` |
| Settled/durable | pass (static) | once-key settlements, cut ledger, harvest summaries, invariants |
| Repeatable/economical | **not verifiable** | no fixed-seed 365-day replay; no second-season runtime proof; no profitability claim |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Full cost stack | `flower-enterprise.ts#flowerEnterpriseBudget` (labour, cooler, packing, cullLoss with ledger posting ids/labour keys) and `#flowerEnterpriseObservation` | source-verified |
| Revenue from real sale postings | `flower-enterprise.ts#salePostings`, `#cropRevenueCents` (crop_sales credit, memo `: ${cropId}`) | source-verified |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `scoring.ts#scoreFarmRun`; `crop-valuation.ts#growingCropValueCents` (repeat-cut stands × remaining cuts) | source-verified |
| Tick/year durability | `tick.ts#runTick`; crop-year keyed settlements and harvest summaries; `withFieldHistoryOncePerCropYear` | source-verified |
| Invariants | `state/invariants.ts#assertStateInvariants` (lot ids/units, cut ledger bounds, pollination factor bounds, cash/ledger) | source-verified |
| Second-season rotation seam | `ROTATION_PATHOGEN_HOST_GROUPS`/`ROTATION_INTERVAL_YEARS` + field history; OS-05 interval row missing | source-verified |
| Guard paths fail safely | early/exhausted cut throws; `COOLING_REQUIRED`/`COOLER_FULL` queue; cull refused then disposed; oilseed conversion rejected | source-verified |
| No runtime profit figure | none — no probe run | not verifiable |

## Complete trace

- **Public tool/action + schema:** `get_flower_enterprise_budget`, `get_finance`, `get_nav_breakdown`, `get_inventory`, `get_field_status`, `get_farm_plan_variance`.
- **Registration & availability:** budget tool registered (`diversification.ts:563`); read tools available in all phases.
- **Handler:** `flowerEnterpriseBudget` reconstructs per-crop margin from ledger truth; `settleFloristDemand` is the only flower revenue writer in the dedicated channel; `sell_direct` writes through the shared market-sale paths.
- **Engine mutation:** ledger cash/crop_sales/losses/labour postings; inventory; `extendedSystems.flowerDemand.settlements`; harvest summaries; field history.
- **Scheduler/Night caller:** Night pass applies decay, notices and settlement notices; year rollover snapshots (`flowerDemandRolloverSnapshot`) pin counters/cull/settlement keys.
- **Persisted state & invariants:** cut ledger with `cycleStartYearIndex/Day`; once-key settlements; four-year harvest-summary retention; invariants over lots/stands/ledger.
- **Observation/alert:** flow of notices into the observation deadline wall; `get_flower_enterprise_budget` publishes grade ladder, headroom, cost stack and enabling tools.
- **Ledger/NAV settlement:** double-entry postings once per event; inventory and cash included in NAV; growing stands marked by `growingCropValueCents` until cut.
- **Exact source symbols:** `flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerDemandRolloverSnapshot`, `#settleFloristDemand`; `ledger.ts#postLedgerEntry`; `scoring.ts#scoreFarmRun`; `state/invariants.ts#assertStateInvariants`.

## Profit reconciliation (source-derived model, not a replay)

Costs that a full season must bear (all source-verified as posted or derived): seed `seed-sunflower_flowers` 12¢/seed × 18,000 seeds/ac (or plug 60¢/cell); N/P/K per uptake curve (95/45/75 lb/ac reference); lime (when stale); crop protection; hired hive service at 0.5 hives/ac; flower-cutter hire and cut crew hours (`labor.ts#flowerCutHoursForAcres` / `postFlowerCutLabour`); cooler nights at `FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY` + handling; packaging via value-added batch cost; freight via sale path. Revenue = integer bunches × 900¢/bunch × grade haircut (0/.08/.22/.65) × buyer standing/market path, held in `settledLotPriceCents`. The dedicated demand settlement is capped at 120–480 bunches/crop-year (OS-04), so a full acre's 5,400-bunch ceiling needs the `florist_direct` 2,400/day channel. **No numeric profit figure is asserted** — catalog provenance is `estimate`/`low` and no season was replayed.

## Repeatability / guard-path checks (static)

| Guard | Static outcome |
|---|---|
| Early / exhausted / out-of-window cut | `flowerStandHarvestReady` false → completion throws; no lot |
| Rain/wind / hail / warm cooler | hail reaches damage; rain/wind unpriced (OS-01); warm holding decays grade via `advanceFlowerQuality` |
| Attempted oilseed conversion | `bushelOnlyLotBlock`, unit mismatch, `NON_BUSHEL_LOT` reject; no 25¢/lb or test-weight path |
| Second season rotation | host-group pressure persists; interval row missing (OS-05) |

## Findings

- OS-04 (Medium, economic): demand cap scale.
- OS-05 (Low): rotation interval row missing.
- No runtime profit/repeatability proof; economic viability **not established**.

**Stage verdict: not verifiable** (technical support is source-verified; a fixed-seed 365-day run and second-season replay were not executed and are explicitly out of scope per operator).
