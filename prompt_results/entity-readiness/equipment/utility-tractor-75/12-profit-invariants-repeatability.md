# 12. Profit, invariants and repeatability

## Scope

Source-reconciled acquisition/fuel/service/repair/lay-up/sale economics, NAV and forced-liquidation inclusion, `assertStateInvariants`, and repeatability (second-year persistence, guard paths) — **source-only; no 365-day run was executed**.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| NAV includes the tractor at `resaleValueCents` | `engine/scoring.ts#scoreFarmRun` (line 862), `#computeDetailedNav`; `#FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` (1165) | source-verified | Pass |
| Costs post once (buy/lease/fuel/service/repair/lay-up/auction) | `applyEffects`, `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `hasLedgerOnceKey`; once-keys for repair, lease, failed auction, fuel delivery | source-verified | Pass |
| Invariants cover the asset and its money | `engine/state/invariants.ts#assertStateInvariants` → `assertMachineSeams`, `assertConditions`, money sweep (`machinery.*.resaleValueCents`, `purchaseCostCents`), `assertStructureReferences` | source-verified | Pass |
| Invariants run post-invoke | `runner/dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` on any changed state | source-verified | Pass |
| Hours/condition/service persist across year boundary | `engine/machinery-system.ts` writes machine fields into the same `state.machinery.machines`; `machineLaidUpForYear` compares `yearIndex`; `lastServiceEngineHours`, `odometerKm`, `calibrationDays` persist | source-verified | Pass (source) |
| Guard paths fail safely | Frozen/mud (`weatherWearMultiplier`, `workWindowGateForOrder`), empty tank, breakdown, cold start — see stage 11 | source-verified | Pass |
| 365-day fixed-seed run completes without harness fault | — | **not verifiable** | **No runtime probe** |
| Second-season repeatability (hours/condition/service persist) | — | **not verifiable** | **No runtime probe** |
| Entity economic viability | — | **not verifiable** | **No runtime probe** |

## Cost/revenue reconciliation (source formulas)

| Line | Source authority | Formula |
|---|---|---|
| New purchase | catalog `purchase_price_cents` | 2,800,000¢ cash → 2,800,000¢ machinery NAV |
| Used purchase | catalog `used_price_cents` + `realisticResaleValueCents` | 1,470,000¢ cash → 609,000¢ NAV (F-UT75-01) |
| Lease | `leaseMachineCostCents(63,000, 12)` | 63,000¢ month 1 + 11 × 63,000¢ scheduled = 756,000¢; 0 NAV; repossessed at expiry |
| Diesel | `dieselQuoteCentsPerL` + `fuelDeliveryCostCents` | base 120¢ + shock/macro; yard +15¢/L with 2% @500 L / 5% @1,000 L discount; pump +20¢/L |
| Burn | `machineFuelBurnL` | 7 L/h × (1 + calibration + terrain + quality uplift) |
| Service | `machineMaintenanceCostCents` | max(dealer repair quote restoring 100, NAV gain) at 100 h or 500 km |
| Breakdown repair | `machineRepairQuote` | conditionGain 20; 2-day base + parts 0/5/2 − express/yard; ×1.5 express; half cash yard |
| Lay-up | `MACHINE_LAY_UP_COST_CENTS` | 8,500¢ per machine-year at Night or via tool |
| Direct sale | `machineSaleQuoteCents` → `auctionSettlement` | resale 25% haircut on condition/hours/age, −3% commission −15,000¢ transport |
| Auction | `machineryAuctionQuoteFor` | `appraisalResaleCents` × (1 ± 10% noise), capped at `navMark × 1.1`, −3% −15,000¢; failed reserve posts 7,500¢ once |

## Repeatability analysis (source-only)

- `machine.engineHours`, `condition`, `lastServiceEngineHours`, `odometerKm`, `calibrationDays`, `laidUp`/`layUpYearIndex`, `coldExposureCount`/`lastColdExposureYearIndex` are all persisted on the machine and re-read after the year rollover. `machineLaidUpForYear` is year-scoped, so a prior-year lay-up does not hide the next season's capacity.
- Guard paths are idempotent on replay: repair is once-keyed; lease payments are once-keyed per `(item, year)`; auction settlement transitions to `sold`/`not_sold`; cold exposure has a per-day stamp; lay-up charges once per year.
- The only season-level quantity that is inherently one-year is the calibration clock (`tyres` 365 days): after 365 days the tyres clock is exactly due again.
- A second 365-day season would require the agent to re-acquire/renew capacity and re-pay the seasonal lay-up cost; the engine's bookkeeping supports that, but the audit did not execute it.

## Verdict on the three axes

| Axis | Result |
|---|---|
| Technical support | Source-complete across all 12 stages; Medium/Low defects listed in [findings-and-fixes.md](findings-and-fixes.md) |
| Economic viability | **Not verified** — no seeded run; used-purchase NAV cliff and fuel-price floor are the two economics defects found |
| Repeatability | **Not verified** — source persistence is sound, but no second-season probe |

## Note on comparisons

Generic reference profitability (e.g. the opening fleet anchors) cannot establish this entity's profitability; the prompt's requirement stands — a fixed-seed 365-day run is the only valid economic proof, and it was not authorized/run.

## Stage status

**Not verifiable** (runtime). Source-level invariants, NAV inclusion and cost posting all pass.
