# 12. Profit, invariants and repeatability

## Scope

Fixed-seed 365-day reconciliation through acquisition/hire, lead, fuel,
operator/switch/service/parts/storm/mismatch against graded sales; second
season durability; guard paths; and the named `runTick` / `buildObservation` /
`postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` loop.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Tick runs full system set and invariants | `runTick` (`tick.ts:83`) validates order, runs systems, `assertSummaryInvariants`, optional `assertStateInvariants` | source-verified | pass |
| Odometer/state persist per phase | `createMachinerySystem` calls `applyMachineOdometer` every phase (`machinery-system.ts:723`) | source-verified | pass |
| Header condition and resale survive tick | `applyMachineWear` and `applyCombineLoss` persist on `machine`/`inventory` within `FarmState` | source-verified | pass |
| Year boundary handled | `layUpYearIndex` compared to `clock.yearIndex`; `repossessExpiredLeases`; lease/purchase expiry ordinals use `dayOrdinal` | source-verified | pass |
| Guard paths fail safely | wet field (`FIELD_NOT_TRAFFICABLE`), wrong crop (`IMPLEMENT_INCOMPATIBLE`), broken header (`MACHINE_OUT_OF_SERVICE` when owned), full bin (`BIN_FULL`) | source-verified | pass |
| Loss history survives | `lot.combineLossApplied`, `machinery.machines` condition, `notices` | source-verified | pass |
| Receivable/ledger survives | `postLedgerEntry` journal + `ledger` persisted in state; `scoreFarmRun` uses ledger balances | source-verified | pass |
| Fixed-seed 365-day run reconciled | Not executed in this pass | — | **not verified** |
| Second-season repeatability | Not executed; source supports durable year-keyed state and wear | — | **not verified** |
| Economic viability | Not inferable from source or scripted reference | — | **not verified** |

## Source-derived arithmetic (not a probe)

- Acquire new: 2,800,000¢, 7-day lead; used: 1,470,000¢, immediate; lease:
  63,000¢/month (first month now, 11 scheduled; 12 months = 756,000¢/year).
- Starting owned header: condition 60, resale 800,000¢.
- Mismatch override: 18% field loss plus 5% dockage on surviving value.
- These are catalog arithmetic only; they do not prove a 365-day run is
  profitable or that the dispatcher completes without harness faults.

## Full trace

- **Loop:** `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler →
  engine mutation → `runTick`/Night systems → `buildObservation` →
  `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.
- **State durability:** entire `FarmState` is persisted each tick/snapshot;
  `restoreRun` refuses a catalog hash mismatch.
- **Observation:** `buildObservation` projects header condition, work orders,
  alert/deadline/notice slices and prior-day result.
- **Scoring:** `scoreFarmRun` reads NAV including machinery
  `resaleValueCents`; sold assets absent; ledger balances from postings.
- **Evidence class:** source-verified for wiring; economic result not verified.

## Stage verdict

**Not verifiable (economic) / Partially functional (technical).** The
technical loop and persistence seams are present; technical gaps remain GH-01,
GH-02, GH-03 and the Low findings. A fixed-seed 365-day run and a second-season
repeat were not executed, so no profitability or repeatability claim is made.
