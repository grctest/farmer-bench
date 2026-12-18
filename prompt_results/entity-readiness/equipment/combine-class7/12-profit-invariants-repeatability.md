# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — the static evidence below is **source-verified**; no fixed-seed 365-day run was executed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | all stage tools registered/provider-visible |
| Reachable | PASS | static availability predicates admit a correct agent |
| Executed | PASS (static) | handlers and Night systems are wired; no runtime confirmation |
| Effective | PASS (static) | variable writes named in prior stages |
| Observable and recoverable | PASS | codes/status tools as catalogued in Stage 11 |
| Settled and durable | PASS (static) | `assertStateInvariants` post-invoke and per-tick; `scoreFarmRun` includes machinery |
| Repeatable and economical | **NOT VERIFIED** | no seeded dispatcher path run; technical support and economics reported separately |

## End-to-end trace (static)

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Tick | `src/farmbench/engine/tick.ts#runTick` runs the canonical ordered system set from `src/farmbench/engine/systems.ts`, including `createMachinerySystem(options.equipment)`; then checks invariants | source-verified |
| Phase clock | 4 phases/day; `src/farmbench/engine/clock.ts` + `machinery.ts#dayOrdinal` (yearIndex×365+day) used by lead-time, calibration, cold-exposure and lease expiry boundaries | source-verified |
| Ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` with once-keys; `applyEffects` recomputes cash from ledger | source-verified |
| NAV/scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav` include `machine.resaleValueCents` via `#rawNavSums`; `#assertNavBreakdownReconciles`; machinery forced haircut 0.75 | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` with machine condition/service checks in `invariants-extra.ts` and post-invoke execution in `runner/dispatcher.ts#invokeToolCore` line 1620 | source-verified |
| Persistence | condition, engineHours, odometerKm, `calibrationDays.combine`, `lastServiceEngineHours`, `coldExposureCount/lastColdExposureYearIndex` are persisted fields read across ticks and year rollovers | source-verified |

## Reconciliation (source-derived arithmetic, not a run)

A fixed-seed year would reconcile: purchase 9,500,000¢ new / 4,987,500¢ used / 213,750¢ per month lease → diesel at `dieselQuoteCentsPerL` + delivery/bulk → ×32 L/h work → rotor/dockage losses on graded lots (`applyCombineLoss`) → rock 25,000¢ + downtime → service (`machineMaintenanceCostCents`) → repairs (`machineRepairQuote`) → 8,500¢ lay-up → sale/auction (`machineSaleQuoteCents`/`auctionRealisedGrossCents` + `auctionSettlement`). The arithmetic authorities are all live; the *realised* result for any seed is **not claimed**.

## Technical support vs economic viability

- **Technical support:** source-proven for all twelve stages; no code-level blocker found in the combine path.
- **Economic viability:** not established. Two source-proven valuation gaps (C7-OPEN-RESALE ≈ 4.675M¢ day-0 write-down on the opening machine; C7-USED-NAV ≈ 2.921M¢ loss at used purchase) materially affect any year's NAV, and no seeded profit figure is available. Neither generic reference profitability nor one seed can establish entity profitability.

## Findings

- No new stage-specific finding; the valuation findings are recorded in Stage 10 / findings-and-fixes.md. Repeatability is explicitly not verified because no runtime probe was authorized.

Back to the [index](README.md).
