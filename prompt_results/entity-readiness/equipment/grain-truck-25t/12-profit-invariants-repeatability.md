# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable**
Evidence: **source-verified** for wiring and arithmetic; **no runtime probe**. Economic viability is **not established**.

## Declared probe frame (not executed)

Seed `grain-truck-25t-audit-2026`; ruleset `standard`; opening scenario = default opening farm with `grain_truck_25t` in `starting_fleet` (condition 60, 6,500 h, 2,200,000c anchor); horizon 365 days / four phases. No dispatcher call was made, so no seed profitability is claimed.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 12.1 | Purchase/lease, distance fuel, service, repair, lay-up, sale/auction all have live handlers | stages 1–10 symbols | Pass (source-wired) | source-verified |
| 12.2 | Freight, receivables and NAV settle through ledger/scoring | `logistics.ts#1230-1245`; `crop-haul.ts#555-564`; `scoring.ts#780-783, #1291-1301`; `ledger.ts#150-290` | Pass | source-verified |
| 12.3 | Hours, km, condition and 500-km service clock persist across ticks/phases/years | `machinery-system.ts#applyMachineOdometer#2361-2386` (every phase), `withRecomputedResale#561-574`, `machineServiceOverdue#747-755`; `tick.ts#83-120` | Pass (source-level) | source-verified |
| 12.4 | Guard paths fail safely | stage 11 matrix | Pass (source-level) | source-verified |
| 12.5 | `assertStateInvariants` runs on post-invoke state and post-tick | `dispatcher.ts#1618-1625`; `tick.ts#116-118`; `runTick` summary tier `#105-109` | Pass | source-verified |
| 12.6 | `scoreFarmRun` includes the asset and its haul costs | `scoring.ts#780-783` (machinery NAV), `#1291-1301` (opening/terminal); freight/handling post to `marketing`/`storage` cash accounts | Pass | source-verified |
| 12.7 | Fixed-seed 365-day run reaches terminal state without harness faults | — | **Not verifiable** (no runtime probe) | none |
| 12.8 | Repeat a second season profitably | — | **Not verifiable** (no runtime probe) | none |
| 12.9 | Fuel/freight reflect full travel cost | one-way `HAUL_DISTANCE_KM` (`task-assignments.ts#276-290`), `roadHaulBurnL#819-826`, `freightCostCents` (`logistics.ts#1090`) | Fail — TR-DIST-FUEL | source-verified |
| 12.10 | Queue idle is charged | `queueIdleCents` disclosed (`logistics.ts#1106, #1280`) but not posted (`#1230-1245`) | Fail — TR-QUEUE-IDLE | source-verified |
| 12.11 | Payload mass reflects the actual crop | fixed 56 lb/bu (`elevator.ts#40`) in all three gates | Fail — TR-PAYLOAD-WEIGHT | source-verified |

## Complete trace

- **Public tool / action + schema.** The full truck tool set (stages 1–11) plus `end_phase`, `end_day`, `get_observation` and `get_nav_breakdown` would be required for a 365-day reconciliation; none were invoked.
- **Registration and availability.** All relevant tools single-registered and provider-admitted; `exportToolSchemas`/`providerVisibleTools` share admission (`registry.ts#968-970, #1157-1183`).
- **Handler.** Source-level handlers are complete (stages 1–11); no handler was executed by this audit.
- **Engine mutation.** Source-level: `applyMachineWear`, `recordMachineDistanceKm`/`accumulateMachineOdometerKm`, `withRecomputedResale`, `applyHaulWorkOrder`, `postLedgerEntry`, `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure`.
- **Scheduler / Night caller.** `CANONICAL_SYSTEM_ORDER` (`tick.ts#26-43`) puts machinery before finance/scoring/observation; `runTick` runs all systems, enforces the exact system set, then checks summary and full invariants (`#83-120`).
- **Persisted state and invariants.** `assertStateInvariants` at post-invoke (`dispatcher.ts#1620`) and post-tick (`tick.ts#117`); `scoreFarmRun` reconciles opening/terminal NAV (`scoring.ts#1284-1301`); `NavBreakdown` component reconciliation (`#1409-1452`).
- **Observation / alert.** `get_observation` and status tools would expose the reconciled state; not exercised.
- **Ledger / NAV settlement.** Cash is recomputed from the ledger (`accountBalanceCents`) in buy/sell/refuel/freight/repair handlers; truck NAV is `machine.resaleValueCents`; no double posting via once-keys and receipt id.
- **Exact source symbols.** `engine/tick.ts#26-43, #83-120`; `runner/dispatcher.ts#1608-1634`; `engine/scoring.ts#780-783, #1016-1040, #1178-1301, #1409-1452`; `engine/ledger.ts#150-290`; `engine/machinery-system.ts#2361-2386, #2680-2760`; `engine/state/invariants.ts#133, #1363, #1568-1577`.
- **Evidence class.** source-verified for presence and arithmetic; no runtime-probed evidence.

## Economic reconciliation (source arithmetic, not a run)

Opening truck value:
- NAV / direct-sale quote: **165,000c** (`scenario.ts` recompute; `realisticResaleValueCents`).
- Direct sale net after 3% + 15,000c transport: **145,050c**.
- Auction net: ~540,400–663,800c (full-condition hammer basis, ±10% noise).
- Used purchase minted at 2,100,000c but carried at 870,000c sale-basis NAV.
- Lease: 90,000c/month × 12 = 1,080,000c; 7-day lead; no equity.

Per 18 km elevator load:
- Fuel: `18 × 0.35 = 6.3 L` charged one-way (round trip 36 km = 12.6 L), × number of loads.
- Freight uses the same one-way km basis.
- Queue idle cents disclosed but not debited.
- Payload cap: `floor(25×2000/56) = 892 bu` (49,952 lb); Feb–Apr axle cap `floor(15000×3/56) = 803 bu`.
- Tank: 300 L with 5 L reserve → 295 L usable ≈ 46.8 one-way loads or 23.4 round trips between refuels.

These figures show a systematic under-charge but do **not** establish whether a season is profitable: that requires a seeded dispatcher run (not executed) and correct distance/idle/weight bases.

## Repeatability assessment

Source-level repeatability is supported: odometer and service clocks persist additively (`accumulateMachineOdometerKm`), condition/resale persist through `withRecomputedResale`, lay-up is year-stamped (`layUpYearIndex`/`layUpThroughYearIndex`), auction listings close on sale, and year rollover is handled by `dayOrdinal`. A second-season runtime verification was not performed.

Back to the [pack index](README.md).
