# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are the active feed lot, ration components, reserve quality, moisture, wet-holding clock, mycotoxin index and spoilage warnings visible before feeding?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_herd_status` (`foundation.ts:282`), `get_welfare_report`, `get_storage_status`, `get_observation`, `manage_livestock action=inspect` |
| Handler | herd status publishes `feedQuality`, `herdRationStatus`, `feedLot`-derived components; storage status publishes wet-holding/silo risk |
| Engine | `src/farmbench/engine/livestock-depth.ts#feedSafetyAssay` (468), `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#preSaleStorageRiskView`, `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `#advanceWetHoldingClocks`
| Persisted state | inventory lot quality/moisture, `feedLot`, storage structures
| Observation | feed-hazard read (v6 observation views), storage risk
| Ledger/NAV | read-only
| Invariant | storage/foundation invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
