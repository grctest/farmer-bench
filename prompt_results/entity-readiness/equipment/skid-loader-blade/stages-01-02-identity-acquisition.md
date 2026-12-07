# Stages 1–2: identity/catalog and acquisition/distinctness

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 1 identity | Stage 2 acquisition |
|---|---|---|
| Public tool/action | `get_machinery_status`; `buy_machine` | `buy_machine` (`machinery.ts:820`) |
| Registration & availability | catalog row; `EQUIPMENT_OPERATIONS` | `buy_machine` schema |
| Handler | `parseEquipmentCatalog` | `buyMachine` (`equipment-acquisition.ts:53`) |
| Engine mutation | none | appends machine, debits cash |
| Scheduler/Night | none | lead-time availability |
| Persisted state | `equipment.json` row | `machinery.machines[]` |
| Observation/alert | machinery status by id | purchase payload |
| Ledger/NAV | none | `recordPurchaseBasis` |
| Exact symbol | `equipment.json:470-497`; `catalog/equipment.ts:8-30` | `equipment-acquisition.ts:53-80` |
| Evidence class | source-verified | source-verified |

## Stage 1 — Identity and catalog

`equipment.json:470-497` defines `skid_loader_blade`, "Skid loader blade",
kind `loader`, tier `T1`, mount `self_propelled`, width 2.1 m, purchase 180000,
used 90000, lease 4800, capabilities `["construct"]`, `crop_scope: []`,
suitable tasks `["grade"]`, `lead_time_days: 0`. `construct` is in
`EQUIPMENT_OPERATIONS` (`catalog/equipment.ts:28`). It is a separate row from
`skid_loader` and from the bucket/forks (`equipment.json:441`, `:470`, `:499`).

## Stage 2 — Acquisition and distinctness

`buyMachine` enforces cash (`equipment-acquisition.ts:59-64`), appends the
machine and debits cash (`:65-79`); lease is monthly × months (`:107-112`).
The `buy_machine` handler mints a used unit at condition 58 / 2000 h
(`machinery.ts:639`; `tools/registry/machinery.ts:1154-1156`). A caller cannot
acquire the blade as a free label: it is a new `machineId`/`equipmentId` row.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 1 Identity | Fully functional | distinct T1 construct loader row, 0-day lead |
| 2 Acquisition | Fully functional | cash/lease/used mint are caller-proof and separate from the loader |
