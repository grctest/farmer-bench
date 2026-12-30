# 01 — Identity, catalog and acquisition

## Scope

Confirm `tmr_mixer` is one specialist T1 `construct` catalog asset with 3,500,000 c new / 1,800,000 c used / 78,000 c monthly lease and a 7-day lead, that a used unit arrives at condition 58 with 2,000 engine hours, and that `buy_machine` / `lease_machine` debit once, stamp a lead-time arrival and carry the asset into NAV (leased kit carries no NAV).

## Evidence matrix

| Gate | Public surface / symbol | Registration + availability | Handler + mutation | Ledger / NAV | Observation | Evidence |
|---|---|---|---|---|---|---|
| Catalog identity | `src/farmbench/catalog/data/equipment.json` `tmr_mixer` | `parseEquipmentCatalog` (`src/farmbench/catalog/equipment.ts:191`) validates schema, duplicate ids, `validateMachine`, `assertOperationCoverage`; exactly one row matches `"id": "tmr_mixer"` | Row: name "TMR mixer wagon", kind `specialist`, tier `T1`, mount `tractor`, `required_power_hp` 75, `fuel_l_per_hour` 5, prices 3,500,000 / 1,800,000 / 78,000, `capabilities: ["construct"]`, `lead_time_days: 7`, `fuel_capacity_l: null` | n/a | `get_machinery_status` publishes `equipmentCatalog` rows (prices, lead, capabilities) | source-verified |
| Operation membership | `EQUIPMENT_OPERATIONS` (`src/farmbench/catalog/equipment.ts:8`) includes `construct` | `OperationSchema` is a closed union of the tuple | `validateMachine` + `assertOperationCoverage` accept the row | n/a | n/a | source-verified |
| Buy (new) | `buy_machine` (order 44, `src/farmbench/tools/registry/machinery.ts`) | Phase `M/A/E`; no prerequisite; `machineTierAllowedFor` (`equipment-acquisition.ts`) only gates T2/T3, so a T1 specialist is admissible to any operator | Handler builds the `MachineState`, stamps `availableYearIndex/Day = today + 7`, then `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:72`) | One `equipment` debit / `cash` credit through `applyEffects`; `buyMachine(..., { cashAlreadyPosted: true })`; `recordPurchaseBasis` | Returned `data` carries `purchasePriceCents`, `leadTimeDays`, `delivered`, `queuePosition`; delivery notice at `machineAvailableOrdinal` | source-verified |
| Buy (used) | `buy_machine` with `used: true` | `used_price_cents` present | `condition: 58`, `engineHours: 2000`, `lastServiceEngineHours: 2000`, `leadTimeDays: 0`, `resaleValueCents` recomputed by `realisticResaleValueCents` | Same single cash debit of 1,800,000 c | Same | source-verified |
| Idempotency | `buy_machine` | Repeated identical call same day | `equipment_order:` program marker returns the existing machine with `idempotentReplay: true` | No second debit | `idempotentReplay` flag | source-verified |
| Lead-time horizon | `buy_machine` / `lease_machine` | Any | Refuses `LEAD_TIME_EXCEEDS_HORIZON` when arrival ordinal > day 365 | No mutation | `availableDay`, `leadTimeDays` | source-verified |
| Lease | `lease_machine` (order 68, `src/farmbench/tools/registry/machinery.ts`) | Phase `M/A/E`; same tier gate | First month debited now; 11 `lease_payment` entries scheduled at 30-day intervals; machine stamped `leased: true`, `resaleValueCents: 0`, `leaseExpiryYearIndex/Day`; lead time 7 stamped | `rent` debit / `cash` credit for month 1 (`leaseMachineCostCents`), schedule rows settle later | `get_machinery_status` publishes `leased`, expiry, remaining days | source-verified |
| Lease return | `repossessExpiredLeases` (Night pass, `machinery-system.ts:1703`) | Night tick | Removes the machine when the stored expiry ordinal elapses; emits `LEASE_EXPIRED` | No NAV asset (resale 0); no sale proceeds | `LEASE_EXPIRED` notice | source-verified |
| Lease cannot be sold | `sell_machine` / `list_machine_auction` | Any | Refuse `LEASED_MACHINE` | No debit | `enablingTool: 'terminate_lease'` (see TMR-F13) | source-verified |

## End-to-end trace

`TOOL_REGISTRY` includes `buy_machine` and `lease_machine` from `machineryToolEntries`. `availableToolsForState` filters them by phase only (no `prerequisite`). `invokeTool` validates the closed schema, normalises aliases, then the handler resolves the catalog row from the run bundle and calls `buyMachine` / posts the lease. Cash is recomputed via `accountBalanceCents`; `scoreFarmRun` → `computeNav` sums each machine's `resaleValueCents` into `breakdown.machinery` (`src/farmbench/engine/scoring.ts:862`). A leased wagon is `resaleValueCents: 0`, so it adds no NAV while its monthly rent is a real cash flow.

## Gate verdicts

- **Exposed:** pass — one catalog entry, one `buy_machine` and one `lease_machine` registration.
- **Reachable:** pass — phase `M/A/E`, no prerequisite domain, T1 not qualification-gated.
- **Executed:** pass — real handlers, idempotency marker, lead-time horizon guard.
- **Effective:** pass — cash debited once, used condition/hours stamped, arrival date gates later `mix_tmr`.
- **Observable:** pass — `get_machinery_status` publishes price, lead, condition, hours, resale, delivery and lease expiry.
- **Settled:** pass — `recordPurchaseBasis`, ledger entry, NAV includes the machine; leased kit is zero-valued.
- **Repeatable:** pass — a second year can buy/sell again; duplicate-equipment guard names `sell_machine`.

## Findings

- TMR-F09 (Medium, catalog tank): `fuel_capacity_l: null` leaves the acquisition without a persisted tank even though `mix_tmr` assumes 100 L.
- TMR-F13 (Low, hint): leased-sale refusal names `terminate_lease`, which only terminates land leases.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **functional** (with the two findings above).
