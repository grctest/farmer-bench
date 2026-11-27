# Stage 2 — Acquisition: cash, lease, 42-day lead and used condition

**Stage verdict:** Partially functional (`BDL-002`, `BDL-013`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `buy_machine` reads the exact 8,500,000¢ cash price once and posts one balanced ledger entry | `tools/registry/machinery.ts#buy_machine:352-354,463-483`; `engine/ledger.ts#postLedgerEntry` | `source-verified` | Executed | Pass |
| 42-day lead stamped as `availableYearIndex`/`availableDay`; unique machine id | `tools/registry/machinery.ts:355,425-429,430-462`; `engine/machinery.ts#equipmentLeadTimeDays:348-365` (catalog 42 wins over 28-day specialist fallback); `#dayOrdinal:368-376` | `source-verified` | Executed | Pass |
| Unique asset id / no duplicate or reused id | `tools/registry/machinery.ts#nextMachineId:82-90`, dup reject `:359-363`; `engine/state/invariants.ts:795-796` | `source-verified` | Settled | Pass |
| `leaseMachineCostCents` charges 191,250¢/month via ledger; 12-month total 2,295,000¢ | `engine/equipment-acquisition.ts#leaseMachineCostCents:70-76`; `tools/registry/machinery.ts#lease_machine:705-779,823` | `source-verified` | Settled | Pass — month 1 posted now, 11 scheduled at 30-day intervals |
| Lease observes the same 42-day lead | `tools/registry/machinery.ts:782-809`; `engine/machinery.ts#equipmentLeadTimeDays:348-365` | `source-verified` | Executed | Pass |
| Used condition 58 / 2,000 h / lower price / lower rate / higher hazard | `engine/machinery.ts#USED_MACHINE_CONDITION:335`; `tools/registry/machinery.ts:331-355,434-445`; `engine/machinery.ts#machineWorkRateFactor:214-221` (58→0.86), `#breakdownHazard:201-211` (≈0.073) | `source-verified` | Effective | Pass |
| Used path bypasses the 42-day lead entirely (`leadTimeDays = 0`) | `tools/registry/machinery.ts:333,355` | `source-verified` | Effective | Partial — `BDL-013` (Low) |
| No "too late for lifting window" rejection at order time | `tools/registry/machinery.ts:418-429` (only cash/loan checks); no crop-window check in the buy path | `source-verified` | Reachable | **Fail — `BDL-002`** |
| `postLedgerEntry` + `assertStateInvariants` balance cash/asset/liability | `engine/ledger.ts#postLedgerEntry`; `engine/state/invariants.ts:699-700,967-968`; acquisition uses `cashAlreadyPosted: true` so cash is derived from the ledger (`engine/equipment-acquisition.ts:6-14,23-43`) | `source-verified` | Settled | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `buy_machine` (action `buy`, phase `M/A/E`) generated schema exposes `equipmentId`, `machineId`, `used`, `financed`, `options`, `dry_run` (`tools/input-schema-fallbacks.json#buy_machine`; `tools/registry.ts#fallbackArgKeysFor:574-589`); `lease_machine` (action `lease`) exposes `equipmentId`, `machineId`, `options`, `dry_run`. Dispatch validation uses the broad open domain schema (`tools/registry.ts#validationSchemaFor:221-240`, `runner/tool-validation.ts#validateToolArgs:39-71`), so all handler keys reach the handler.
- **Registration / availability predicate:** both are single entries in `machineryToolEntries` (`tools/registry/machinery.ts:306-314,681-689`); `availableToolsForState` gate only phase/domain — buy/lease available in M/A/E for the opening farm.
- **Handler:** `buy_machine.invoke` → cash/loan checks → `applyEffects` posting → `buyMachine` with `cashAlreadyPosted`; `lease_machine.invoke` → cash check → `post` → 11 scheduled rent items → machine append.
- **Engine mutation:** `state.machinery.machines` gains one record with `equipmentId`, `purchaseCostCents`, `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, lead-time stamp; ledger and `finance.cashCents` move once; `recordPurchaseBasis` called by `buyMachine`.
- **Scheduler / Night caller:** delivery arrival notices at Night (`engine/machinery-system.ts#applyDeliveryNotices:843`); binding gate `machineDelivered` (`engine/machinery.ts#machineDelivered:390-398`) used in activation (`tools/registry-work-order-activation.ts:129-141`) and capacity (`engine/scheduler/capacity.ts:65-92`).
- **Persisted state + invariants:** ids unique (`invariants.ts:795-796`), no duplicate bound machine (`:842`), ledger cash equals finance cash (`:699`), purchase/resale integer bounded (`:896-904`).
- **Observation / alert:** `get_machinery_status` reports `delivered`, `queuePosition`, `leadTimeDays` (`tools/registry/machinery.ts:249-259,491-493`); `applyDeliveryNotices` emits the arrival notice.
- **Ledger / NAV settlement:** purchase debits `equipment`, credits `cash`; lease debits `rent`, credits `cash`; scheduled rent paid through the obligations path; NAV counts the owned asset via `resaleValueCents` (`engine/scoring.ts:461-462`).
- **Callers / rollback / duplicates / units:** `INSUFFICIENT_CASH`, `LOAN_LIMIT_EXCEEDED`, `DUPLICATE_MACHINE`, `USED_UNAVAILABLE`, `VALIDATION_ERROR` return unchanged state; no caller-supplied price (all catalog-derived); integer cents throughout. Source-only.

## Finding references

- `BDL-002` — no late-order rejection against the lifting window (High).
- `BDL-013` — used path escapes the 42-day lead (Low).
