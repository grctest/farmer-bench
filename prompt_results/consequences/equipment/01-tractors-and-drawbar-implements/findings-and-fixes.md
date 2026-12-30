# Findings and fixes

Severity-ranked, source-derived. Every finding names exact file/symbol, caller
chain, persisted consequence, proposed fix and a paired positive/negative
regression. Evidence class: `source-verified` unless noted. No runtime probe ran.

## Summary

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Machine fuel contamination has no public writer; `stampMachineFuelQuality`/`fuelQualityUpliftPct` are dead and the buyer-refusal chain is unreachable. |
| F-02 | Medium | Custom-hire repair cover cannot be booked; `bookCustomHireReplacement` has no caller. |
| F-03 | Low | `machineFireRecoveryQuoteCents` helper has no caller (required fire path still works). |

## Resolved since prior audit

The prior `prompt_results/` report was a static anchor listing; each prior item
is re-adjudicated here.

| Prior finding | Status now | Evidence |
|---|---|---|
| `scenario.ts#STRUCTURES` not exported | **Resolved (not a defect)** | It is a module-internal constant consumed by `buildStartingState` in the same module; export is not required for the live path. |
| `machinery-system.ts#rollMachineFireIgnition` not exported | **Resolved (not a defect)** | Called inside `createMachinerySystem`; export is not required. The full fire path is wired (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss` → `settleMachineFireCleanup`). |
| `emergency-response.ts#machineFireRecoveryQuoteCents` zero occurrences | **Still open, re-scoped as F-03 (Low)** | Confirmed zero production callers; the required fire settlement path nonetheless works. |

---

## F-01 (High) — machine fuel contamination is unreachable

- **Exact symbols**
  - `src/farmbench/engine/machinery.ts#stampMachineFuelQuality` (no caller) and `#fuelQualityUpliftPct` (reads `fuelContaminationPct`, but no writer).
  - `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (draws FIFO yard lots through `fuelLotExitGate`, never writes `fuelContaminationPct`).
  - `src/farmbench/engine/machinery.ts#fuelQualityUpliftPct` → consumed by `fuelConsumptionPosting` / `machineFuelBurnL` (so the seam is live but starved).
- **Caller chain**: no public tool → `stampMachineFuelQuality` → `fuelContaminationPct`. `refuel` only accepts lots that pass `fuelLotExitGate`; a contaminated lot is refused before it can reach the tank.
- **Persisted before/after**: before — `MachineState.fuelContaminationPct` must be absent/0; after any public call — still unchanged. **WRONG FUEL can never raise machine condition/fuel consequences.**
- **Ledger/NAV effect**: none (nothing reaches it). The *lot* path is settled and blocked from sale/hire/feed/collateral by `fuelLotExitGate`.
- **Severity**: High for the audit's contamination gate (contract explicitly requires contamination + buyer refusal), not an exploit (no value is minted).
- **Proposed fix**: either (a) add an explicit protected refuel path (e.g., `refuel` accepts an `acceptContaminated` override only when the drawn lot is contaminated) that calls `stampMachineFuelQuality` and persists `fuelContaminationPct` so `fuelQualityUpliftPct` raises burn and preserved condition/valuation gates surface the result; or (b) delete the dead seam and strike the prompt claim. Option (a) preserves the current safety design; option (b) is honest.
- **Pair of regressions** (fixed-seed, dispatcher-only):
  - **Positive**: `refuel{ machineId: 'row_crop_tractor_150', acceptContaminated: true }` from a contaminated lot succeeds; assert `machine.fuelContaminationPct > 0`; Night burn is within `(1+qualityUplift)` factor; `sell_machine`/`get_machinery_status` names the contamination; a `repair_machine` or `clean` clears it **only** at a paid price; ledger has exactly one posting.
  - **Negative**: the same `refuel` from the same lot without the override returns `FUEL_CONTAMINATED`; assert `action` leaves `fuelTankL` and `fuelContaminationPct` unchanged and no ledger entry.

## F-02 (Medium) — custom-hire repair cover has no caller

- **Exact symbols**
  - `src/farmbench/engine/shop.ts#bookCustomHireReplacement` (zero callers)
  - `src/farmbench/engine/shop.ts#quoteRepairReplacementCover` (surfaced via `shopAlerts`)
  - `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` and `#customHireWindowCostCents`
- **Caller chain**: `manage_shop` status surfaces a quote/window, but no public action invokes `bookCustomHireReplacement`; the `hire_contractor` tool exists but books crew-days (`bookContractor`), not the quoted repair-cover.
- **Persisted before/after**: quote returns `windowAvailable`/`freeCrewDays`, but `shop.jobs` has no replacement record, `MachineState.readyTick` is unchanged and no `contractor_expense` posts.
- **Ledger/NAV effect**: none — the priced replacement is never charged.
- **Proposed fix**: add a `manage_shop` action (`action: 'book_replacement'`, `machineId`) or a standalone tool that validates `quoteRepairReplacementCover` and calls `bookCustomHireReplacement`; keep `contractor_expense` debit, `workshopJobId`/`readyTick` stamps and the `readyYearIndex` clock.
- **Pair of regressions**:
  - **Positive**: force a breakdown (`outOfService`) on `row_crop_tractor_150`, `manage_shop{action:'book_replacement', machineId}` → `ok:true`, `cashCents` falls by `feeCents` once, `machine.workshopJobId` set and `readyTick` advanced; a second call is refused; NA V unchanged other than the fee.
  - **Negative**: the same call with insufficient cash returns `INSUFFICIENT_FUNDS` (or with a full pool returns `CONTRACTOR_UNAVAILABLE`) and leaves `readyTick`/ledger untouched.

## F-03 (Low) — `machineFireRecoveryQuoteCents` has no caller

- **Exact symbol**: `src/farmbench/engine/emergency-response.ts#machineFireRecoveryQuoteCents` (zero occurrences in `src/` beyond its declaration).
- **Caller chain**: the required fire chain works without it (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss` → `settleMachineFireCleanup`, cleanup 4500 c once-keyed). This helper returns a combined cleanup+repair quote that nothing publishes.
- **Persisted before/after**: no effect.
- **Proposed fix**: surface the combined quote in `get_machinery_status`/`repair_machine` quotes, or remove the helper so it does not read as a live quote authority.
- **Pair of regressions**: positive — status shows fire damage and a recovery quote that equals `4500 + repair_machine` estimate; negative — after cleanup+repair, the quote is no longer outstanding and no second 4500 c debit posts.
