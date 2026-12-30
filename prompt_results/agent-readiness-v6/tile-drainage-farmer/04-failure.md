# 04 Failure

## Scope

Trace storm blowout probability, automatic repair-order creation, `repair_tile`,
activation/recovery, engine-derived repair cost, and duplicate-repair prevention.

## Evidence matrix

| Gate | Exact source | Result | Class |
|---|---|---|---|
| Blowout probability | `agronomy-field-weather.ts#blowoutProbabilityForField` → `stormTileBlowoutProbability` (storm night) or `tileBlowoutProbability`; uses `slopePctForField`, `tileCondition`, `outletBlocked`, `outletControl`, `outletSetDay`, `installYearIndex` | bounded 0..0.95 (**source-verified**) | source-verified |
| Storm trigger | `isBlowoutStormNight`: `rainMm >= 25` or `windMs >= 15`; otherwise probability 0 | dry/calm night never blows out (**source-verified**) | source-verified |
| Roll placement | `settleFieldWeatherAndSoil` (only when `completedClock.phase === 'night'`, tile intact, not already blown out, cooldown inactive, no repair pending) rolls `uniform(seed,'weather', year*365+day, 'tile-blowout:<field>')` | seeded, deterministic (**source-verified**) | source-verified |
| Once-per-season | `tileBlowoutCooldownActive(field, yearIndex)` skips the roll; `stampTileBlowoutSeason` persists `lastBlowoutYearIndex` with the blowout; `repairTileBlowout` deliberately does not clear it | at most one field-visible blowout per crop year (**source-verified**) | source-verified |
| Blowout effect | `applyTileBlowout` sets `tileBlowout:true`, `outletBlocked:false`, `tileCondition × 0.6`, `waterwayCondition × 0.7`; returns `tileBlowoutRepairCostCents` | persisted degrade (**source-verified**) | source-verified |
| Automatic repair order | none — `settleFieldWeatherAndSoil` accepts `repairOrders: WorkOrderState[]` but never pushes to it; no `createWorkOrder`/`planOperation` call for `repair_tile` exists anywhere in `src/` | **not implemented in current source** (**source-verified**) | source-verified |
| Notice | `TILE_BLOWOUT` notice (`NOTICE-TILE-BLOWOUT-<field>-<year>-<day>`) with `enablingTool` implied by message `call repair_tile`; `observe-alerts.ts` `drainage:blowout:<field>` names `repair_tile` | actionable (**source-verified**) | source-verified |
| `repair_tile` handler | order 60.02, `infrastructure.ts`, phase `M/A/E`, domain `operations`, generated closed schema; unknown/missing drainage → `NOT_FOUND`; not blown out → `NO_BLOWOUT`; cost from `tileBlowoutRepairCostCents(field.drainage)`; cash gate → `INSUFFICIENT_CASH`; ledger debit `structures` / credit `cash`; `repairTileBlowout(field.drainage)`; completes any bound `repair_tile` work order | live recovery (**source-verified**) | source-verified |
| Repair cost | `tileBlowoutRepairCostCents(field)` = `round(acres × tile.installCostCentsPerAcre × 0.08)` | engine-derived (caller `repairCostCents` ignored) (**source-verified**) | source-verified |
| Duplicate repair prevention | `repair_tile` → `NO_BLOWOUT`; `repairTileBlowout` sets `tileBlowout:false`; `applyTileRepairCompletion` only when `effectData.kind === 'repair_tile'` | exactly once (**source-verified**) | source-verified |
| Work-order completion path | `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion` → `applyTileRepairCompletion` (posts ledger, clears blowout, stamps `lastTileInspectionDay/Year`) | reachable only if a `repair_tile` work order exists; currently no creator (**source-verified**) | source-verified |
| Ledger / NAV | debit `structures` / credit `cash` (capitalized); NAV recovers via `fieldTileValueCents` condition × effective ratio | NAV restored; see TD-01 (**source-verified**) | source-verified |
| Invariants | `assertDrainageState` (`tileBlowout` not separately asserted but bounded condition and gain) | survives tick (**source-verified**) | source-verified |

## Trace

Night blowout: `scheduler` (night sweep) → `agronomy` (`settleFieldWeatherAndSoil`) →
`blowoutProbabilityForField` → `applyTileBlowout` → `stampTileBlowoutSeason` →
`tileBlowoutDetail` + `TILE_BLOWOUT` notice → observation alert → agent calls `repair_tile` →
`NO_BLOWOUT` guard → `tileBlowoutRepairCostCents` → cash gate → `postLedgerEntry` →
`repairTileBlowout` → `field.drainage.tileBlowout = false` and condition ≥ 0.9. (**source-verified**)

The prompt's prior note described an auto-queued blowout repair as an unbound `construct` order
(D-08). Current source has **no auto-queued repair order at all**; the `repairOrders` parameter is
dead and the `repair_tile` work-order completion branch is now reachable only if some other
caller creates that order (none does). Direct `repair_tile` is the working recovery path and
completes exactly once (M-63-1 does not reproduce).

## Findings touching this stage

- **TD-01 (Medium, prior D-01)** — `repair_tile` posts the repair cost to `structures`
  (capitalized) instead of the `repairs` expense account, unlike `repairInfrastructureAsset`.
- **TD-05 (Low)** — `lat.md/weather.md` still states that a blowout "queues a `repair_tile` work
  order built with `planOperation` and `createWorkOrder`", and `repairOrders` is dead plumbing.
- **TD-07 (Low)** — `repairTileBlowout`/`applyTileRepairCompletion` do not clear
  `trafficabilityGain`, leaving a stale (blown-out) gain until the next Night sweep.
- **TD-08 (Low)** — the blowout alert copy says "throttled to 15%" but the effective coefficient
  is `0.15 × 0.6` = 9% of design.
- **TD-09 (Low)** — `get_drainage_status.blowoutProbability` uses the storm-only probability, so
  it reads 0 on every calm/dry day.
- **TD-10 (Low)** — the generated `repair_tile` schema still declares `repairCostCents`, which
  the handler silently ignores (cost is engine-derived).

## Status

- Evidence class: **source-verified** only
- Runtime probe: not performed
- Outcome: failure + direct repair loop is live; no auto-queue; repair capitalized.

