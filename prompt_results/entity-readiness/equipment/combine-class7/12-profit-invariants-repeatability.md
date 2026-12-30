# 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional (source-verified); economic viability not
established.** State persistence, invariants and scoring all carry the combine
and its losses; no fixed-seed 365-day run was executed, and the shipped starting
valuation is 825,000¢ against a 5,500,000¢ catalog anchor.

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Year boundary | clock rolls day 365 → `yearIndex+1`; calibration `calibrationDays` are absolute ordinals so the 365-day combine clock persists; `layUpYearIndex`/`layUpThroughYearIndex` compare year | `engine/clock.ts#advancePhase`; `engine/calibration.ts#calibrationOverdue`; `engine/machinery.ts#machineLaidUpForYear` | source-verified |
| Hours / condition persist | `engineHours`, `condition`, `odometerKm`, `mudWorkHours`, `coldExposureCount` all persisted; wear writes via `withRecomputedResale` | `engine/machinery.ts#applyMachineWear`; `engine/state/land-state.ts` | source-verified |
| Invariants | `assertStateInvariants` runs at Night close and post-invoke; bounds clock, machinery ids, condition, grain tank, fuel, combine settings, ledger balance | `engine/state/invariants.ts#assertStateInvariants`; `invariants-foundation.ts`; `runner/dispatcher.ts` | source-verified |
| Scoring | `scoreFarmRun` = terminal NAV − opening NAV on holding or forced-liquidation basis; machinery bucket is `Σ resaleValueCents`, liquidation haircut 0.75 | `engine/scoring.ts#scoreFarmRun`, `#collectRawSums` | source-verified |
| Determinism | seeded RNG streams (`machinery`, `machinery.auction`, `machinery.spill`); canonical hashing | `core/rng.ts`; `engine/machinery.ts#auctionRealisedGrossCents`; `machinery-system.ts` | source-verified |
| Day-0 economics | opening combine NAV: 5,500,000 × (1 − 0.6) × (1 − 0.2) × 0.75 = 825,000; direct resale nets ~785,250; used purchase at 4,987,500 mints 2,066,250 | source arithmetic from `realisticResaleValueCents` | source-verified |
| Fuel economics | 32 L/h × quoted diesel (~120¢/L + delivery/macro) per hour; 500 L tank; bulk tiers | `machineFuelBurnL`, `dieselQuoteCentsPerL`, `fuelDeliveryCostCents` | source-verified |
| Loss carry | rotor/cracked-grain loss reduces graded bushels and lot value at completion; rock damage posts 25,000¢; maintenance/repair/lay-up post to `repairs`; sale/auction posts gain/loss | as cited in stages 3–10 | source-verified |
| Loop closure | the loop has real tools and Night callers for every stage; no dead end found | stages 1–11 | source-verified |

## Trace (one-year path, source-derived)

| Step | Tool / system | Mutation |
|---|---|---|
| Acquire (optional) | `buy_machine` used/new, `lease_machine` | `machinery.machines`, ledger/term loan |
| Configure | `configure_machine` | `headerId`, `combineSettings`, switch hours |
| Calibrate | `calibrate_equipment {kind:'combine'}` | `calibrationDays.combine`, 2 worker hours |
| Refuel | `refuel` yard/pump | `fuelTankL`, diesel inventory/ledger |
| Harvest | `harvest_field` / `activate_work_order` / `harvest_field` | stand→lot via `applyCropWorkOrderCompletion`, combine loss and rock/header outcomes |
| Unload | `unload_grain` | lot `storageStructureId`, `grainTankBu` |
| Service / repair | `schedule_maintenance`, `repair_machine` | condition, `outOfService`, `readyTick`, ledger |
| Lay up | `lay_up_machine` / Night `applyMachineLayUp` | 8,500¢, `laidUp`, cold exposure protected |
| Resell | `sell_machine` / auction tools | cash, equipment, gain/loss, NAV |
| Score | `scoreFarmRun` | holding/forced NAV |

## Findings touched

- **CC7-01 (High)** — day-0 NAV write-down vs catalog anchor.
- **CC7-02 (High)** — loss authority mismatch (affects bushels and profit).

## Runtime

No fixed-seed 365-day run was executed. Repeatability is therefore **not
proven**; the path is source-verified only.

