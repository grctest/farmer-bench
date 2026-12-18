# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** The source contains the full accounting chain (purchase/lease, fuel at quoted rates, chemical waste, maintenance, repair, lay-up, auction/sale, receivables and NAV) and the invariant/score hooks, but the operator explicitly forbade running any test or fixed-seed dispatcher probe in this audit. No 365-day sprayer-year was executed, so neither technical repeatability nor economic viability is claimed.

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Purchase → fuel → waste → service → repair → lay-up → sale chain | stages 1–10: `buy_machine`, `refuel`, `applyCalibrationConsequences`, `runScheduledMaintenance`, `repair_machine`, `lay_up_machine`, `sell_machine`/auction | Each leg source-wired; full-year reconciliation not executed — `source-verified` (legs), `not verifiable` (run) |
| Invariants survive tick/phase/year | `engine/tick.ts#runTick` calls `assertStateInvariants` (night close / validateAlways); `runner/dispatcher.ts:1620` on post-invoke state; `core/calendar.ts#DAYS_PER_CROP_YEAR=365`, `#TICKS_PER_CROP_YEAR=1460`, `clock.ts#advancePhase` rolls year | Hooks present — `source-verified`; multi-year persistence not probed |
| Scoring includes asset and costs | `scoring.ts#scoreFarmRun`, `#computeNav:780-781`, `#FORCED_LIQUIDATION_HAIRCUTS.machinery=0.75`, `#forcedLiquidationNav`, `#terminalSettlementPayout` | Confirmed — `source-verified` |
| Guard paths fail safely | `machine-capability.ts` verdict, `operatorQualifiedForOperation`, `application-constraints.ts`, `work-order-label-checks.ts`, `lender.ts#lienSaleGuard`, repair/sale once-keys | Confirmed for mud/frost/wind/empty-tank/overdue-calibration/uncertified-hired/breakdown — `source-verified` |
| Owner certification guard | owner exempt (stage 11) | **SP-HIGH-01 (High, open)** — `source-verified` |
| Repeatability across second season | 180-day calibration stamp, `coldExposureCount` year-indexed, `layUpYearIndex`, `lastServiceEngineHours`/`odometerKm`, `resaleValueCents` all persisted; lease expiry Night repossession (#679) | Source-persisted — `source-verified`; second-season dispatcher path not re-probed |
| Fixed-seed 365-day reachability | `core/rng.ts#uniform` stateless streams, `calendar.ts` horizon, `systems.ts#createStandardSystems` | Static evidence only — `not verifiable` at runtime |

## Complete trace

- **Public tool / schema.** The whole sprayer tool surface is stage-listed; `end_day`/`reflect`/sleep are dispatcher-owned (`registry/clock.ts#clockToolEntries` previews only).
- **Registration / availability.** No duplicate registrations; all recovery/ops tools provider-visible in their phases.
- **Handler → engine mutation.** Each leg commits through the dispatcher on success and rolls back on rejection.
- **Scheduler / Night caller.** `engine/systems.ts#createStandardSystems` assembles `scheduler`, `machinery`, `agronomy`, `finance`, etc.; `tick.ts#runTick` runs them in canonical order (`CANONICAL_SYSTEM_ORDER`) and checks invariants.
- **Persisted state / invariants.** `FarmState` core + optional seams; `state/invariants.ts#assertStateInvariants` and per-domain modules; snapshots hashed by `persistence/snapshot-storage.ts`.
- **Observation / alert.** `observe.ts#buildObservation` per round; notices/deadlines/opportunities bounded and enabled-tool-validated.
- **Ledger / NAV settlement.** Double-entry `ledger.ts#postLedgerEntry` with once-keys; `scoring.ts` dual-basis NAV; forced-liquidation terminal posting only on forced basis.
- **Exact source symbols.** `tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `systems.ts#createStandardSystems`; `scoring.ts#scoreFarmRun`, `#computeNav`; `state/invariants.ts#assertStateInvariants`; `dispatcher.ts#invokeToolCore`, `#invokeTool`; `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`.

## Findings and resolution notes

- No runtime probe was performed (operator constraint). Committed artifacts (`docs/reference/*`, `tests/*`) are dated evidence, not proof that today's source behaves identically, and are not treated as runtime success here.
- Technical support is **partial** (one High, two Medium, two Low findings); economic viability is **not established**. A fixed-seed 365-day sprayer-season counterfactual with careful-vs-control NAV would be required; this audit does not run one.
- **Resolved since prior audit:** odometer realism-only (F-EQ-02) — `machinery-system.ts#applyMachineOdometer` runs in the unconditional night pass at #671 in every ruleset (`source-verified`).
