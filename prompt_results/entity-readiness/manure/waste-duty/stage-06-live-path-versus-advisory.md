# Stage 6 — Live path versus advisory

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** Both Night paths are genuinely live: `advanceWasteNightTick` is called from `finance/lending-night.ts` (via the finance Night composer) and `wasteInspectionOutcome` is called from `automation.ts` (via `runNightAutomations` in the scheduler). But the two live paths overlap: they both charge spill liability and both emit inspection notices, producing a double/uncapped charge (WD-01) and duplicate notices (WD-08). Several documented helpers are never called by live code: `nextCollectionDay`, `wasteDutyTotalCents` and `expiredProductApplied` are only defined and re-exported.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `advanceWasteNightTick` has a live caller | Pass | `finance/lending-night.ts:63` import, `:237` call inside `covenantsNight` with `clock.phase === 'night'` — source-verified |
| `covenantsNight` runs in the Night composer | Pass | `finance-system.ts:190` inside `createFinanceSystem` (`clock.phase !== 'night'` returns state at `:139-141`) — source-verified |
| `wasteInspectionOutcome` has a live caller | Pass | `automation.ts:54` import, `:513` inside `advanceWasteInspectionNight` — source-verified |
| `advanceWasteInspectionNight` runs every Night | Pass | `automation.ts:576` inside `runNightAutomations`; `scheduler/index.ts:2326` calls `runNightAutomations` whenever `completedClock.phase === 'night'` — source-verified |
| `advanceManureStorageNight` live caller | Pass | `finance-system.ts:184` — source-verified |
| `manureStorageSafe` live callers | Pass | `manureAlerts` (`engine/manure-storage.ts:1181`) and `apply_manure` (`tools/registry/manure.ts:597`) — source-verified |
| `manureReconciliation` live callers | Pass | `advanceManureStorageNight` (`:563`), `daysToFull` (`:710`), `manureAlerts` (`:1202`), `manage_manure status` (`:222`) — source-verified |
| `wasteCollectionDue` live caller | Pass | `get_waste_status` (`tools/registry/operations.ts:149,157`) — source-verified |
| `nextCollectionDay` live caller | **Fail** | defined `engine/waste-system.ts:148`; only re-exported (`public/engine.ts:695`, `public/engine-operations.ts:245`) — **WD-09** (source-verified) |
| `wasteDutyTotalCents` live caller | **Fail** | defined `:477`; only re-exported — WD-09 (source-verified) |
| `expiredProductApplied` live caller | **Fail** | defined `:408`; only re-exported — WD-09 (source-verified) |
| Duplicate inspection / double liability | **Fail** | `advanceWasteInspectionNight` pays `outcome.liabilityCents` with no stamp every Night (`automation.ts:517-545`) while `advanceWasteNightTick` accrues the same spill via `wasteNightLiabilityAccrualCents` (`waste-system.ts:546-575`) — **WD-01** (source-verified) |

## Complete trace

- **Public tool / action and exact schema:** no direct caller; Night systems. `get_waste_status`/`get_spill_status` read the persisted state.
- **Registration and availability predicate:** not tools; scheduler system `scheduler` (order 4) and finance system (order 14).
- **Handler:** `runNightAutomations` (`engine/automation.ts:565`) → `advanceWasteInspectionNight` (`:470`) → `wasteInspectionOutcome`; `createFinanceSystem` (`engine/finance-system.ts:131`) → `covenantsNight` (`lending-night.ts:196`) → `advanceWasteNightTick`.
- **Engine mutation:** ledger charges (fines/cash), `programsState.applications` stamps, `programsState.funds` cumulative liability, `notices` appends, `extendedSystems.waste` collection/spill state.
- **Scheduler / Night caller:** `scheduler/index.ts:2326` (automation) and `finance-system.ts:190` (waste tick); both fire in the same Night tick.
- **Persisted state and invariants:** `programsState.applications/funds` track `waste_liability_posted:{spillId}` and per-day inspection stamps; `state/invariants-waste.ts#assertWasteState` validates the spill/collection records.
- **Observation / alert:** both paths append numbered notices; `get_observation` carries the notices; `observe-alerts.ts:5680-5683` maps the codes to enabling tools.
- **Ledger / NAV settlement:** fines debit / cash credit; cash recomputed via `accountBalanceCents`; `payOrAccrue` books unpaid remainder to `accounts_payable`.
- **Exact source symbols:** `advanceWasteNightTick`, `wasteInspectionOutcome`, `advanceWasteInspectionNight`, `runNightAutomations`, `covenantsNight`, `advanceManureStorageNight`, `wasteLiabilityStamp`, `wasteNightLiabilityAccrualCents`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: partially verified
