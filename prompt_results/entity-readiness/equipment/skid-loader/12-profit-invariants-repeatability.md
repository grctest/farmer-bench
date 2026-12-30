# Stage 12 — Profit, invariants and repeatability

**Verdict for this stage: partially functional (source-verified).** The
mechanics for reconciliation, invariants and persistence exist; the loader is not
a positive standalone profit centre on source arithmetic, and no fixed-seed
second-season run was executed.

## Requirement

Reconcile a 365-day year (purchase or lease, fuel, maintenance, repair, lay-up,
sale/auction) against structure condition/resale preserved; repeat a second
season to prove hours/condition/service clock persist; prove guard paths fail
safely; verify `assertStateInvariants` and `scoreFarmRun` include the loader,
its structures and NAV.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Fixed-seed 365-day reconciliation | not run | — | — | No runtime probe; arithmetic below is source-derived |
| Second-season persistence | source-verified (by design) | source-verified | `MachineState` fields; `machineLaidUpForYear`; `machineHoursUntilService` | `engineHours`, `condition`, `lastServiceEngineHours`, `odometerKm`, `calibrationDays`, `layUpYearIndex` persist; lay-up expires by year comparison |
| Guard paths fail safely | source-verified | source-verified | `machineCapabilityVerdict`; `machinery-system.ts` pauses; `repair_machine` once-key | mud/frost/empty tank/breakdown/cold start/failed structure codes all non-destructive |
| `assertStateInvariants` includes loader | pass | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; called post-invoke in `src/farmbench/runner/dispatcher.ts` | checks machine ids, resale/purchaseCost non-negative, condition bounds, lay-up structure reference |
| `scoreFarmRun` includes loader + structures | pass | source-verified | `src/farmbench/engine/scoring.ts#scoreFarmRun` | machinery bucket sums `machine.resaleValueCents`; structures bucket sums structure NAV incl. infrastructure |
| Ledger settlement | pass | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` | acquisition, fuel, service, repair, lay-up, sale/auction post through one ledger |

## Source-derived 365-day reconciliation (not a run result)

Assumptions: 100 engine-hours of construct work in a warm, dry year; diesel at
the published 120¢/L base; no breakdown; classified from current formulas.

| Path | Cash out | Cash in | Net |
|---|---|---|---|
| Buy new then sell after 100 h | 3,000,000 + ~67,500 fuel + ~110,250 service | ~2,123,850 (2,205,000 appraisal × 0.97 − 15,000) | ≈ **−1.05M¢** |
| Buy used (1,575,000, condition 58/2000 h) then sell | 1,575,000 + ~67,500 fuel + ~54,000 service | ~540,228 | ≈ **−1.16M¢** |
| Lease 12 × 67,500¢ | 810,000 + ~66,150 fuel + ~142,500 service | 0 (no resale) | ≈ **−1.02M¢** |

- Fuel figure: 500 L at 5 L/h; 141.75¢/L delivered with no bulk (135¢/L) ⇒
  67,500¢; at the 500 L tier 132.3¢/L ⇒ 66,150¢.
- Service: `machineMaintenanceCostCents` prices the condition-gain repair quote,
  floored at the restored NAV (`machineMaintenanceCostCents`); at 95→100
  condition the NAV floor dominates.
- **Structure benefit**: a single construct job restores 10% of the structure's
  full-condition basis, e.g. the opening `grain_bin_hopper` (800,000¢ basis) is
  +80,000¢ resale. A failed bin or silo raises Night spoilage by 0.25 (capped at
  2×), so avoiding that is the real economic case; it is not a resale spread.

## Guard paths and repeatability

- `machineLaidUpForYear` compares `layUpYearIndex` to `state.clock.yearIndex`,
  so a previous-year lay-up no longer blocks the next season and the
  `layUpThroughYearIndex` cover reaches spring.
- The 100-hour service clock is `engineHours - lastServiceEngineHours`; both
  survive the season boundary, so an unserviced loader starts the next year
  already due, and `runScheduledMaintenance` catches it at Night.
- `assertStateInvariants` runs after each dispatch (`dispatcher.ts`), so a
  corrupt machine/structure state fails loudly rather than silently scoring.

## Economic verdict (source-derived)

Technical support and economic viability are separate: the loop is wired, but
the skid loader is a cost centre whose value is fixed-asset resilience. No
fixed seed was run, so profitability is **not claimed**; a run is required to
confirm the spoilage avoided outweighs the ~1M¢ annual ownership cost.

