# Stage 1 — Orientation

Does the agent see grain moisture, ambient temperature, relative humidity and aeration state?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_bin_safety_status` and `manage_storage` readouts |
| Reachable | Yes | `infrastructure.ts:454-459`, `storage.ts:1814` |
| Executed | Yes | risk/air resolution (`infrastructure.ts:460-520`) |
| Effective | Yes | moisture, grain temp, RH, wet hours, risk, grade |
| Observable | Yes | `grainStorageRiskReadout` (`drying.ts:1402-1418`) |
| Settled/durable | N/A (read-only) | - |
| Repeatable/economical | Yes | free |

## Trace

- Ambient air: `storageAirForDay({}, storageWeather(state, seed))` yields temperature and RH from
  seeded weather (`storage.ts:483`, `212-234`; `storage-logistics.ts:276-309`).
- Aeration state: successful aeration writes metadata via `withAerationMetadata`
  (`storage.ts:1246-1253`).
- Moisture and grade are shown by the storage risk readout (`drying.ts:1402-1418`).

## What works

The agent can read, per lot, moisture, grain temperature, ambient RH, wet-holding hours and limit,
mycotoxin index, heat-damage share and grade before choosing to aerate or dry.

## What is broken or missing

None found for orientation.

## Source symbols

`src/farmbench/engine/storage-logistics.ts#storageAirForDay`,
`src/farmbench/engine/drying.ts#grainStorageRiskReadout`. Evidence class: source-verified.
