# Stage 12 — Profit, invariants and repeatability

## Verdict

**Partially functional — technical path complete; economics capital-heavy.**
The ledger/NAV/invariant mechanics are consistent at source and guard paths fail
safely with specific codes. Fixed-seed source arithmetic shows a positive
per-acre operating margin only with regular care, while the whole-field pond
design and parcel sizes make entry and payback a multi-year capital decision
(F-08). No runtime 365-day run was performed.

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler / mutation | Night / scheduler | Persisted state & invariants | Observation | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Fixed constants | — | — | 400,000¢/acre; 200¢ fingerling; 100¢ feed; 500¢ care; 500¢/lb | — | — | status economics publishes all | — | `POND_CAPITAL_CENTS_PER_ACRE`, `FINGERLING_COST_CENTS`, `FISH_FEED_CENTS_PER_FINGERLING`, `POND_CARE_COST_CENTS`, `FISH_CENTS_PER_LB` | source-verified |
| Ledger posts once | all fish cash actions | — | `postLedgerEntry` once per action; each handler updates `finance.cashCents` from ledger | — | cash = ledger `cash` (invariant) | — | cash/ledger | `postLedgerEntry`, `accountBalanceCents` | source-verified |
| NAV includes asset + inventory | `sell_fish`, `build_fish_pond` | — | `structures` (pond capital) + `inventory` (fish lot) | — | pond structure condition write-down | NAV breakdown | `collectRawSums`, `pondStructureConditionCents` | source-verified |
| Repeatable second cycle | `stock_fish_pond` after harvest | order 150 | resets `growthDays`, health/survival, clears maturity; pond id/structure reused | Night runs again | invariants rechecked on every tick | status resets | new 300¢/fingerling charge | `stockFishPond`, `advanceAquacultureNight` | source-verified |
| 21st pond guard | `build_fish_pond` | — | `POND_LIMIT_REACHED` | — | invariant also rejects >20 | — | no post | `buildFishPond` | source-verified |
| Overstock guard | `stock_fish_pond` | — | `FINGERLING_CAP_EXCEEDED` | — | invariant rejects >cap | — | no post | `stockFishPond` | source-verified |
| Out-of-season guard | `stock_fish_pond`, `harvest_fish_pond` | — | `OUT_OF_SEASON` | — | — | — | no post | `pondActionInSeason` | source-verified |
| Water shortage guard | Night + status | — | shortage → health/mortality; notice | Night | `waterShortagePct` | `POND_WATER_SHORTAGE` | disposal cost | `pondWaterSupplyL`, `advanceAquacultureNight` | source-verified |
| Underfed guard | `manage_fish_pond` ration | — | growth `0.5/day` → weight below 1.5 lb | Night | `growthDays` | status | — | `careForFishPond`, `advanceAquacultureNight` | source-verified |
| Dead-fish sale guard | `sell_fish` | — | `DEAD_FISH_NOT_SALEABLE` | — | — | alert | no cash | `sellFish` | source-verified |
| Duplicate/sold-twice guard | `sell_fish` | — | inventory decrement/splice; `INSUFFICIENT_INVENTORY` | — | non-negative inventory invariant | — | — | `sellFish`, `assertNonNegative` | source-verified |
| Day/year boundary | Night | canonical order | day 365 → next year; `pondActionInSeason` carry-over; `maturedYearIndex` | `advanceAquacultureNight` | pond state retained; invariants on read | observation after restore | — | `tick.ts#runTick`, `pondActionInSeason` | source-verified |

## Fixed-seed 365-day arithmetic (source-derived; not a run)

Recorded configuration for the planned probe: seed
`fish-pond-audit-2026-12-28`, ruleset `realism_v1`, standard opening scenario,
365-day horizon. This pass did not execute it.

Per-acre (1 acre, 500 fingerlings, 120 nights, no drought/hot stress, plan
ration):

| Case | Revenue (500¢/lb × grade) | Variable cost | Operating margin |
|---|---:|---:|---:|
| Care every 3 days, grade A | 420 lb × 550 = 231,000¢ | 150,000 stock + 20,000 care + 1,100 disposal = 171,100¢ | **+59,900¢** |
| Care daily, grade A | 231,000¢ | 150,000 + 60,000 + 1,100 = 211,100¢ | **+19,900¢** |
| Care every 3 days, grade B | 420 lb × 500 = 210,000¢ | 171,100¢ | **+38,900¢** |
| Unattended, grade C | ~58 lb × 425 ≈ 24,650¢ | ~150,000¢ | **≈ −125,350¢** |

Notes:

- Survival comes from compounding `0.005` for 120 Nights, with health-100
  no-stress conditions, yielding ≈280 survivors from 500 (44% mortality; the
  published docs say "roughly 45% grow-out mortality").
- The 400,000¢/acre pond capital is excluded from operating margin. Payback on
  pond capital alone is ~6.7 years at +59,900¢/acre/year under ideal
  conditions.
- The minimum shipped owned field is 35 acres, so a real pond requires
  14,000,000¢ pond capital plus 6,426,000¢ land. Opening cash is 10,000,000¢
  and the operating line cap is 5,000,000¢; land may be financed up to 80% LTV,
  but pond capital needs collateral-backed debt. This is an economic viability
  caveat, not a technical harness fault.
- Terminal NAV includes the pond structure (400,000¢/acre, condition-priced)
  and unsold fish inventory; the forced-liquidation basis applies the shared
  structures haircut (0.5) and inventory haircut (0.85), so a pen-only year can
  still lose on the liquidation mark.

## Guard path summary (all fail safely, source-verified)

| Path | Result |
|---|---|
| 21st pond | `POND_LIMIT_REACHED` (not reachable with 6 shipped parcels, F-16) |
| Over-stocking >500/acre | `FINGERLING_CAP_EXCEEDED` and invariant |
| Out-of-season stock/harvest | `OUT_OF_SEASON` |
| Water shortfall | persisted shortage, `POND_WATER_SHORTAGE` notice, higher mortality |
| Underfed fish | growth halved to 0.5/day; harvest below 1.5 lb |
| Dead-fish lot | `DEAD_FISH_NOT_SALEABLE` |
| No harvest work order | `WORK_ORDER_REQUIRED` |
| Inactive harvest order | `WORK_ORDER_NOT_ACTIVE` (also triggered by F-01 timing) |
| No survivors | `NO_SURVIVORS`, no lot |
| Same lot twice | `INSUFFICIENT_INVENTORY` / removed lot |
| Lien on fish lot | `SALE_REQUIRES_LIEN_RELEASE` |

## Repeatability notes

- A second cycle is structurally supported: after harvest the pond is
  unstocked, and `stockFishPond` resets growth/health/survival. Two 120-day
  cycles cannot both fit cleanly inside the 60–330 season from day 60 only if
  care/season timing is tight (60→180, 181→301 works); a cycle crossing the year
  boundary is admitted by `pondActionInSeason` for a prior-year stock.
- Persistence: `aquaculture` is part of `ExtendedSystemsState`; snapshots parse
  it, invariants validate it, and observation rereads it. No separate store
  table is needed.
- The invariant hub runs on every validated tick, so a corrupted pond
  (`health >100`, `fingerlings > cap`, duplicate id, negative residue) fails at
  the phase boundary.

## Gaps

- **F-08** — economic entry/payback and missing per-pond economics readout.
- **F-16** — 20-pond cap non-binding with the catalog; pond id reuse.
- **F-01** — repeatability of the harvest leg is phase-sensitive.
- **F-14** — no ongoing feed/maintenance cost past maturity.
- The 500¢/lb catalog price is a provisional, 15%-tolerance estimate, not a
  sourced market anchor.

## Technical support vs economic viability

- **Technical support:** partial — all handlers, persistence, observations,
  alerts, ledger, NAV and invariants are present; F-01 and medium gaps remain.
- **Economic viability:** not established for a standalone 365-day fish
  enterprise. Source arithmetic shows positive per-acre operating margin under
  careful management, but capital intensity and the whole-field pond rule make
  a first-season pond a financed, multi-year investment rather than a profitable
  one-season enterprise. No runtime seed proves entity profitability.
