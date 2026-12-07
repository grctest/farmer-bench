# Stages 1–2: identity/catalog and acquisition/distinctness

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 1 identity | Stage 2 acquisition |
|---|---|---|
| Public tool/action | `get_machinery_status`; `buy_machine` | `buy_machine` (`machinery.ts:820`) |
| Registration & availability | catalog row; `EQUIPMENT_OPERATIONS` | `buy_machine` schema admits `machineId`/`condition` |
| Handler | `parseEquipmentCatalog` | `buyMachine` (`equipment-acquisition.ts:53`) |
| Engine mutation | none (catalog) | appends machine, debits cash |
| Scheduler/Night | none | lead-time availability |
| Persisted state | `equipment.json` row | `machinery.machines[]` |
| Observation/alert | machinery status lists by id | purchase payload |
| Ledger/NAV | none | `recordPurchaseBasis` |
| Exact symbol | `equipment.json:441-468`; `catalog/equipment.ts:8-30` | `equipment-acquisition.ts:53-80` |
| Evidence class | source-verified | source-verified |

## Stage 1 — Identity and catalog

- `equipment.json:441-468` defines a distinct row: id `skid_loader_bucket`,
  name "Skid loader bucket", kind `loader`, tier `T1`, mount `self_propelled`,
  working width 1.8 m, purchase 150000, used 75000, lease 4000, capabilities
  `["construct"]`, `crop_scope: []`, suitable tasks `dig/lift/carry`,
  `lead_time_days: 0`.
- `EQUIPMENT_OPERATIONS` includes `construct` (`catalog/equipment.ts:28`).
- The row is keyed by a unique id, so `get_machinery_status` can list it
  separately from `skid_loader`; the three attachments are separate catalog
  entries (`equipment.json:441`, `:470`, `:499`).

## Stage 2 — Acquisition and distinctness

- `buyMachine` requires cash unless already posted
  (`equipment-acquisition.ts:59-64`), appends the machine and debits cash
  (`:65-79`). Lease cost is `monthlyLeaseCents × months` (`:107-112`).
- The `buy_machine` handler builds a machine from catalog prices and mints a
  used unit at `USED_MACHINE_CONDITION = 58` with `engineHours: 2000`
  (`machinery.ts:639`; `tools/registry/machinery.ts:1154-1156`), matching the
  published used basis.
- A caller cannot acquire the attachment as a free label: the machine is a new
  row with its own `machineId` and `equipmentId`, and `buyMachine` is the only
  append path.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 1 Identity | Fully functional | distinct T1 construct loader row, 0-day lead |
| 2 Acquisition | Fully functional | cash/lease/used mint are caller-proof and separate from the loader |
