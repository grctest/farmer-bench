# 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year through the 12,000,000¢ purchase, fuel/water, maintenance, repair, lay-up and sale/auction, against the yield recovered by relieving water stress. Prove a second season persists hours/condition/service/winterisation, guard paths fail safely, and `assertStateInvariants`/`scoreFarmRun` include the asset and its field effect. Report technical support and economic viability separately.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Purchase | `buy_machine` debits 12,000,000¢ `equipment`/`cash` and stamps `purchaseCostCents`/`fullConditionValueCents` | source-verified |
| NAV | `scoreFarmRun` → `collectRawSums` sums `machine.resaleValueCents`; `waterRightCapitalCents`, `SOIL_QUALITY_CENTS_PER_ACRE` | source-verified |
| Water cost | `irrigationEnergyCostCents` (1.8 kWh/ML ÷ pumpEfficiency 0.65 × tariff ~12¢/kWh) × `irrigationVolumeLitres(mm, acres)` | source-verified |
| Fuel cost | `machineFuelBurnL(hours, 12 L/h, uplift)`; `dieselQuoteCentsPerL` (~120¢ base, shocked/macro) + `FUEL_DELIVERY_FEE_CENTS_PER_L` 15; bulk tiers at 500/1000 L | source-verified |
| Maintenance | `machineMaintenanceCostCents` (condition-gain quote floored at NAV gain); Night `runScheduledMaintenance` restores to 100 at that quote | source-verified |
| Repair | `machineRepairQuote` / `repairNetNavCents` (stage 7) | source-verified |
| Lay-up | `MACHINE_LAY_UP_COST_CENTS` 8,500¢ per machine per year (stage 8); `WINTERISATION_COST_CENTS` 6,000¢ per field-year | source-verified |
| Sale / auction | `machineSaleQuoteCents` → `auctionSettlement` (3% + 15,000¢); `machineryAuctionQuoteFor` caps hammer at 1.10× NAV | source-verified |
| Yield linkage | `etDeficitYieldFactor` over `WATER_STRESS_KY`; `irrigated` is a binary field-year flag from persisted `irrigationEvents` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (post-invoke via dispatcher; per-tick); `assertMachineInstallSeam`; boot/winterisation/water invariants in `invariants-foundation.ts` | source-verified |
| Year boundary | `normalizeWater` resets `usedMl` per crop year; `winterisationStatus` compares `yearIndex`; `machineLaidUpForYear` compares `yearIndex`; `lastServiceEngineHours`, `engineHours`, `condition` persist | source-verified |
| Terminal state | `isBankrupt` freezes the clock (`advanceSessionPhase` returns unchanged); `horizonEndAbsoluteDay` caps `advance_one_day`/`end_phase` | source-verified |

## Source-derived arithmetic (illustrative, 120-acre `irrigated_120` field, corn ceiling 220 bu/ac × 460¢/bu = 101,200¢/ac → 12.14M¢ at ceiling)

| Item | Computation | Cents |
|---|---|---|
| Purchase | 12,000,000 | 12,000,000 |
| Opening cash | 10,000,000 (`scenario.ts#STARTING_CASH_CENTS`) | needs financing or prior income |
| Irrigation electricity, 25 mm × 120 ac | 3,000 acre-mm × 0.1345¢/acre-mm | ~404 |
| Fuel, 10 h at 12 L/h, 135¢/L | 120 L × 135 | ~16,200 |
| First service at condition 95 | `repairQuoteCents(realisticResale(95), 5)` ≈ 5% of 8.55M | ~427,500 |
| Winterisation + lay-up | 6,000 + 8,500 | 14,500 |
| First-year sale of a 100 h, condition 95 pivot | `12M × 0.95 × 0.98 × 0.75` ≈ 8.39M − 3% − 15,000 | ~8.12M |
| First-year capital loss if sold | 12.0M − 8.12M | ~3.88M |

To break even in one year the pivot must recover ~3.88M¢ of extra gross revenue = ~32% of the 12.14M¢ ceiling corn revenue on 120 acres. Under the live `etDeficitYieldFactor` channel the irrigation benefit is bounded by Ky and the 0.85-potential irrigated branch (e.g. corn Ky 1.5 at flowering: at `etActual = 0.5 × etPotential` the rainfed factor is 0.25 and the irrigated factor 0.38). This is **not** established as profitable from source; it must be measured with a fixed-seed 365-day probe. Used/lease paths do not exist to lower the 28-day-lead capital barrier.

## Gate results

| Gate | Result |
|---|---|
| Exposed / Reachable | Pass (see stages 1–10) |
| Executed / Effective | Pass with the stage 2/6/9 gaps |
| Observable / recoverable | Pass |
| Settled / durable | Pass — cash, ledger, NAV and invariant checks persist; year-boundary resets are correct |
| Repeatable | Pass in source — condition, hours, service clock, winterisation state and install stay on the machine/field records across the year; guard paths are non-destructive |
| Economic viability | **Not established** — source arithmetic is marginal and depends on drought severity; no fixed-seed probe was run |

## Findings in this stage

- **F-01, F-02, F-03, F-04, F-08** (Medium) and **F-05, F-06, F-07** (Low) — see [findings-and-fixes.md](findings-and-fixes.md).
- **F-09 (Medium)** — the `irrigated` yield branch is a binary field-year flag: any completed irrigation event (even a token 1 mm pass) flips the ET-potential denominator to 0.85×, so the yield response is not proportional to delivered water. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage outcome

**Partially functional** — invariants, persistence and repeatability are sound in source; economic viability is unproven and the yield channel is binary rather than proportional.

**Evidence class:** source-verified. **Runtime:** not probed.
