# Verification - maintenance debt and capacity cascade

## Evidence base read

- `lat.md/` top-level non-test docs, with the implementation map taken from `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `machinery-labor.md`, `finance.md`, `finance-night.md`, `scheduler.md`, `scoring.md`, `invariants.md`, `state-model.md` and `persistence.md`.
- Root `README.md` and `CHANGELOG.md`.
- Source (read in full or at the cited symbols): `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `shop.ts`, `scheduler/capacity.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`, `scheduler/carry-over.ts`, `scheduler/machine-capability.ts`, `finance-upkeep.ts`, `upkeep.ts`, `finance-system.ts`, `finance/obligations-night.ts`, `ledger.ts`, `scoring.ts`, `effects.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `lender.ts`, `facade.ts`, `persistence/snapshot-storage.ts`, `tools/registry.ts`, `tools/registry/machinery.ts`, `tools/registry/machinery-repair.ts`, `tools/registry/machinery-logistics.ts`, `tools/registry/machinery-auction.ts`, `tools/registry/shop.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts`, `tools/registry/scheduler.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/systems.ts`, `engine/clock.ts`, `engine/scenario.ts`, `catalog/data/equipment.json`.

## Authorized probe evidence

**None.** No minimal fixed-seed public-dispatcher probe was authorized for this audit. No probe was run, and no call transcript or hash is recorded here. Every claim below is source-derived or committed-artifact.

## Explicitly not run

No tests, no lint, no typecheck, no `lat check`, no full checks, no live model provider, no runtime simulation, and no snapshot/replay execution. The repository was not modified outside this result folder.

## Source-derived checks

| # | Check | Method | Result |
|---|---|---|---|
| V-01 | Every in-scope tool is registered and provider-visible | `TOOL_REGISTRY` assembly in `tools/registry.ts:133-213`, `:844-905`, `#providerVisibleTools` `:968-970` | PASS - `repair_machine`, `schedule_maintenance`, `manage_shop`, `defer_upkeep`, `complete_upkeep`, `get_upkeep`, `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`, `calibrate_equipment`, `refuel`, `sell_machine`, the auction trio and the scheduler tools are all present |
| V-02 | No in-scope handler is gated by an unavailable predicate | No `available`/`prerequisite` on the machinery, shop, finance or scheduler entries; only `hire_contractor` is externally gated | PASS |
| V-03 | Wear per pass is bounded | `Math.min(5, ...)` at `machinery.ts:276-279` | PASS |
| V-04 | Breakdown probability is bounded | 0.25 standalone (`machinery.ts:310`), 0.6 after uplift (`:328`, `:332`) | PASS |
| V-05 | Header breakage is bounded | `Math.min(0.25, ...)` at `machinery.ts:368` | PASS |
| V-06 | Condition writes are clamped | `withRecomputedResale` clamps 0..100 (`machinery.ts:566`) | PASS |
| V-07 | Fuel cannot draw below the 5 L reserve | `fuelBurnAgainstReserve` (`machinery.ts:1493-1513`) | PASS |
| V-08 | Cold exposure is bounded | 6 nights/year (`machinery.ts:1609`), <= 8 points (`:1627-1631`), decay (`machinery-system.ts:2645-2648`) | PASS |
| V-09 | Shop jobs and parts are bounded | 12 jobs / 12 lines (`shop.ts:34-38`), oldest completed dropped (`:107-119`) | PASS |
| V-10 | Repair cash is once-keyed | `hasLedgerOnceKey` before write (`machinery-repair.ts:328`), `postOnceKeyedLedgerEntry` (`:415-441`), `repairLedgerOnceKey` (`ledger.ts:301-306`) | PASS |
| V-11 | Fire cash loss is once-keyed | `machine-fire-loss:<fireEventId>` (`machinery-system.ts:1777-1789`) | PASS |
| V-12 | Auction failed-sale fee is once per listing | `relistCostCents` stamp (`machinery-auction.ts:234-290`) | PASS |
| V-13 | Flat upkeep accrual is capped and marked | `finance-upkeep.ts:81-105`, cap 53 weeks (`:28`) | PASS |
| V-14 | Time-weighted upkeep leg has no marker or cap | `upkeep.ts:375-433` - no `funds` read, no `onceKey`, no clamp | **FAIL** (F-09-04) |
| V-15 | Time-weighted yearly arithmetic | `sum_{d=1..365} D*(ceil(d/7)-1)*100/7 = 9282*100/7*D = 132,600*D` cents; flat cap `= 5,300*D` cents | **FAIL** - 25.02x the cap (F-09-04) |
| V-16 | Upkeep deferral age survives the year boundary | `max(0, clock.day - deferredFromDay)` with day-of-year only (`upkeep.ts:354-369`) | **FAIL** - resets (F-09-09) |
| V-17 | Debt haircuts any valuation | `assetDebtHaircutPct` callers outside its definition/public re-exports: none | **FAIL** (F-09-06) |
| V-18 | Observation upkeep summary reads real fields | `V6UpkeepRow` cast at `observe.ts:231-242` versus `UpkeepItem` at `upkeep.ts:133-145` | **FAIL** - always 0 (F-09-07) |
| V-19 | Capacity slot count equals the bindable fleet | `capacity.ts:372-398` does not exclude `machineServiceOverdue` or lease-expired; `machine-capability.ts:154-256` refuses both | **FAIL** (F-09-08) |
| V-20 | `completeRepairJob` preserves a newer downtime owner | `shop.ts:442-457` writes `outOfService:false, readyTick:0` unconditionally | **FAIL** (F-09-05) |
| V-21 | Replacement cover is bookable | `bookCustomHireReplacement` callers in `src/farmbench`: none | **FAIL** - helper-only (F-09-15) |
| V-22 | Night lay-up respects cash | `machinery-system.ts:2495-2512` has no cash check; `machinery-logistics.ts:1611` does | **FAIL** (F-09-10) |
| V-23 | `defer_upkeep` debt is state-derived | `finance.ts:923-978` accepts caller `debtPoints`/`hours`/`materialsCostCents` | **FAIL** (F-09-11) |
| V-24 | Tank fuel is expensed once | `fuel_expense`/`inventory` at refuel (`machinery-logistics.ts:1079-1098`) plus `fuel`/`inventory` at burn (`scheduler/index.ts:2146-2203`) | **FAIL** (F-09-12) |
| V-25 | Cold exposure uses overnight temperature | `(tMinC+tMaxC)/2` (`machinery-system.ts:2586`) | **FAIL** (F-09-13) |
| V-26 | Lay-up year authority is single | `machineLaidUpForYear` (`machinery.ts:733-738`) vs `layUpProtectionActive` (`machinery-system.ts:2389-2399`) | **FAIL** (F-09-14) |
| V-27 | Repair completion re-validates resume gates | `completeReadyRepairs` (`machinery-system.ts:1049-1122`) does not call `autoResumeDecision` | **FAIL** (F-09-16) |
| V-28 | Resume observed weather matches dispatch | `observedConditionsForOrder` uses `dailyWeather(seed, day)` (`scheduler/index.ts:543-565`); dispatch uses `weatherForRunDay` | **FAIL** (F-09-17) |
| V-29 | No machinery reset at the year boundary | `clock.ts:99-131` only increments `yearIndex`; no machinery/shop/upkeep/lien reset found | PASS |
| V-30 | Snapshot replay does not duplicate rows | `writeSnapshotImpl` reuses `(run_id, tick, state_hash)` (`snapshot-storage.ts:74-82`) | PASS |
| V-31 | Ledger invariants reject unbalanced or duplicate once-key postings | `assertLedgerBalanced` (`ledger.ts:438-479`) | PASS |

## Replay and year-boundary assertions (source-derived)

- **Replay from snapshot:** all systems are deterministic functions of `FarmState` plus seeded streams (`systemSeed`), and `stateHash` is a canonical hash of the whole state (`facade.ts:443-445`). Replaying a recorded tick from its snapshot reproduces the same postings, including once-keyed repairs.
- **Repeated Night over an already-posted state:** the flat upkeep leg is skipped by `upkeep_accrual_tick:<year>:<day>:<phase>`, but the time-weighted leg recomputes the same increment from unchanged items and posts again. This is the only in-scope posting that is not replay-safe.
- **Day 365 -> year 1 rollover:** condition, engine hours, odometer, service clocks, `readyTick`, shop jobs, parts, liens, machine auctions, upkeep rows and debt points are preserved; `layUpYearIndex`/`coldExposureCount`/accrual markers re-base by year comparison; the time-weighted upkeep age resets incorrectly.

## Non-re-probed statements

- No runtime was re-probed. The exact breakdown draws, fuel/cash trajectories, NAV figures and second-season outcomes stated anywhere in this folder are **source-derived projections**, not observed results.
- The opening-fleet sum quoted in `lat.md/scoring.md:23` is a committed-artifact figure and was not re-derived at runtime.
- Prior reports in this folder are historical and were not treated as current truth.
