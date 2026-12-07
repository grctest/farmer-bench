# Stage 1 - Identity, catalog and acquisition

## Stage question

Is `irrigation_pivot` a T2 irrigation asset loaded once, with `irrigate_run` and `winterise_irrigation`, valid under `validateMachine`; does `get_machinery_status` expose the installed field; does `buy_machine` charge 12,000,000 c with a 28-day lead; and are used and lease attempts refused with `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE`?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog row: 12,000,000 c, 28-day lead, T2, irrigation | `src/farmbench/catalog/data/equipment.json` (`irrigation_pivot`) | source-verified | Confirmed |
| Operations include irrigate_run and winterise_irrigation | `src/farmbench/catalog/equipment.ts:8-32` (`EQUIPMENT_OPERATIONS`) | source-verified | Confirmed |
| Catalog parses and validates | `src/farmbench/catalog/equipment.ts:191` (`parseEquipmentCatalog`), `:296` (operation coverage) | source-verified | Confirmed |
| Used refusal | `src/farmbench/tools/registry/machinery.ts:856-866` (`USED_UNAVAILABLE`) | source-verified | Confirmed |
| Lease refusal | `src/farmbench/tools/registry/machinery.ts:1688-1696` (`LEASE_UNAVAILABLE`) | source-verified | Confirmed |
| Lead time delays delivery | `src/farmbench/tools/registry/machinery.ts:1141-1145` (available ordinal), `machinery.ts#machineDelivered` | source-verified | Confirmed |
| Installed field published | `src/farmbench/tools/registry/machinery.ts:771` (`installedFieldId`) | source-verified | Confirmed |
| Purchase adds the asset and records basis | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | source-verified | Confirmed |

## Full trace

1. **Public tools** - `buy_machine`, `lease_machine`, `get_machinery_status`.
2. **Schema** - `equipmentId`, `used`, financing/options.
3. **Handler** - `buy_machine` (`machinery.ts:824`), `lease_machine` (`:1657`).
4. **Engine mutation** - `buyMachine` appends the machine and records purchase basis (`equipment-acquisition.ts:53-80`).
5. **Scheduler/Night** - `machineDelivered` gates work until the lead elapses.
6. **Observation** - status exposes condition, hours, fuel, installed field, out-of-service.
7. **Ledger/NAV** - cash debit via the tool; asset basis recorded.
8. **Invariants** - `installedFieldId` must name an existing field (`state/invariants.ts:1387-1391`).

## Source-verified specifics and gaps

- The catalog row has `used_price_cents: null` and `lease_cents_per_month: null`, so both refusals are genuine and specific.
- A used purchase would arrive at condition 58 / 2,000 h, but is impossible for this asset.
- No gap found in this stage.
