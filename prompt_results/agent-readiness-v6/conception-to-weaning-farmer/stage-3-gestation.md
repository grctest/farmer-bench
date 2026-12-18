# Stage 3 — Gestation

**Verdict:** **Fully functional at the engine/Night layer** (one documented observation inconsistency). `breeding.daysBred` is the birth authority; the `BREED-*` parturition row is explicitly `forecastOnly`, and loss ordering/rolled due dates are handled in current source.

**Evidence frame:** seed `1`; `realism_v1`; `individual`; breedable herd acquired via `buy_livestock`; 365-day horizon (a cow bred on day ≤82 can calve and wean inside the season; a later breeding crosses the year boundary).

## Complete trace

| Gate | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | No dedicated gestation tool: state is read through `get_herd_status` (`breeding.status`, `daysBred`, `gestationDays`, `calvingDate`, `calvingDue`). `calvingDue` now publishes `dueDay`/`dueYearIndex` with `forecastOnly` — **C-02 resolved**. | `tools/registry/foundation.ts#herdStatus` (715–744) | source-verified |
| Reachable | Read tools phase `*`; no hidden prerequisite. `calvingDate` (unrolled) vs `calvingDue` (rolled) is a disclosure inconsistency (CW-L3). | `foundation.ts` (719–744) | source-verified |
| Executed | Night `advanceHerdForTick` calls `advanceHerdGestation(herd, completedClock.phase, {seed, yearIndex, day, tMaxC, rhPct})` on the live Night path; `advanceHerdGestation` returns `{}` outside `night`. | `engine/livestock-tick.ts#advanceHerdForTick` (783–789); `engine/livestock-breeding.ts#advanceHerdGestation` (237–340) | source-verified |
| Effective | Once `daysBred >= window.gestationDays`, calving resolves. Loss gate `gestationLossProbability(herd, tMaxC, rhPct)` = 0.01 baseline + 0.06 thin/overconditioned + 0.04 health<70 + 0.05 disease + `thiConceptionPenalty` (≤0.15), capped 0.25; seeded on `uniform(seed,'livestock',day,rngPhaseCoordinate(year,'night','gestation',herdId))`. A loss reopens the dam and mints **no** calf and **no** colostrum (lines 312–322). A successful calving carries a fractional litter accumulator so ewe litters converge on 1.5 rather than rounding up (lines 305–337). | `livestock-breeding.ts#gestationLossProbability` (357–373), `#thiConceptionPenalty` (346–350), `#advanceHerdGestation` (290–339) | source-verified (the two new symbols named in the prompt are live) |
| Scheduler/Night | Due-date authority is `advanceGestation` inside `advanceHerdGestation`; the `BREED-*` scheduled row is `forecastOnly:true` and never settles a second birth (breed handler lines 568–579). | `livestock-breeding.ts#advanceGestation` (65–84); `breedLivestock` (566–580) | source-verified |
| Persisted/invariants | `breeding.daysBred` advances nightly; `litterAccumulator` bounded 0..1 and `newbornHead` bounded by `assertLivestock` (lines 202–211); feedlot legacy bred state normalized to open without adding calves. | `state/invariants-livestock.ts#assertLivestock`; `livestock-breeding.ts` (259–269) | source-verified |
| Observation/alert | `calving:${herd.id}:due` fires at ≤14 days remaining; `calving:${item.id}:scheduled` fires from the `forecastOnly` row within 14 days; `get_advanced_reproduction_status` lists pending AI. | `engine/observe-alerts.ts` (1894–1934) | source-verified |
| Ledger/NAV | Gestation itself posts nothing; NAV changes only at calving/sale (see stage 4/7). | — | source-verified |
| Repeatable/economical | Reopen → rebreed works; a loss is non-destructive to dam age/value; year-boundary due dates are normalized. | `advanceHerdGestation` (312–322), `scheduleSyncProtocol` (189–203) | source-verified |

## Clock agreement check

| Source | Value | Agreement |
|---|---|---|
| `manageLivestock action=breed` | `gestationDays` from `BREEDING_WINDOWS[expected]`; caller value echoed as ignored (`ignoredArgs`) | authoritative |
| Scheduled `BREED-*` item | `dueDay = ((dueOrdinal-1)%365)+1`, `dueYearIndex = floor((dueOrdinal-1)/365)`, `forecastOnly:true` | consistent, forecast only |
| `advanceHerdGestation` | `advanceGestation` with `BREEDING_WINDOWS[herd.breeding.species].gestationDays`, Night only | actual birth authority |
| `get_herd_status.calvingDue` | copies `dueDay`/`dueYearIndex` from scheduled item | consistent |
| `get_herd_status.calvingDate` | `clock.day + remaining`, no year index | **inconsistent across year boundary (CW-L3)** |

## Findings touching this stage

**CW-L3 (Low)** — `calvingDate` does not roll into next year. C-02 (resolved) is explicitly not re-reported; the correct `calvingDue` field is present.

## Gate result

Exposed **PASS** · Reachable **PASS** · Executed **PASS** · Effective **PASS** · Observable **PARTIAL** (`calvingDate`) · Settled **PASS** · Repeatable **PASS**.
