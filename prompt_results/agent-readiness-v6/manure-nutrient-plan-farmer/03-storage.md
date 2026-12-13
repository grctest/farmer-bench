# Stage 3 - Storage

Persona registers storage, tracks fill and avoids overflow. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `manage_manure action=register` | `src/farmbench/tools/registry/manure-storage.ts:...` -> `src/farmbench/engine/manure-storage.ts#registerManureFacility` (`342-390`) | priced by kind and capacity |
| `manage_manure action=status` | `manure-storage.ts` -> `manureReconciliation` (`446-465`), `daysToFull` (`702-721`), `manureAlerts` (`1168-...`) | M/A/E |
| Night fill | `#advanceManureStorageNight` (`558-700`), called from the finance Night (see [06-deadlines.md](./06-deadlines.md)) | - |
| Daily generation | `#dailyManureKg` (`527-535`) | from calibrated species baselines |
| Overflow | capacity clamp, one fine per episode (`571-624`) | `manureOverflowMarks` |
| Compost | `#buildCompostPile` (`861-...`), `#turnCompost` (`935-...`) | cure in the Night pass (`625-676`) |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` | - |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | register validates kind, positive capacity, unique id, facility cap, cash | pass | `registerManureFacility:348-369` | source-verified |
| Reachable | cost quoted from the published per-kg table | pass | `manureFacilityRegistrationCostCents` (`329-339`) | source-verified |
| Executed | facility persisted with level 0, condition 100 | pass | `377-389` | source-verified |
| Night | fill = herd-pool delta (not a second estimate) | pass | `565-567` | source-verified |
| Night | accepted fill bounded by headroom; clamp loss removed from the herd pool | pass | `572-590,677-699` | source-verified |
| Overflow | fine once per episode, marks cleared once below freeboard | pass (MF-04 resolved) | `589-622` | source-verified |
| Overflow | overflow mass is destroyed with a fine, not stored elsewhere | pass by design | `577-578,688-691` | source-verified |
| Compost | cured only after required turns and cure days; cure labour charged once | pass | `645-675` | source-verified |
| Application draw | `apply_manure` claims `storageDrawn` without checking the draw | **fail** (MF-08) | `manure.ts:680-683,723`, `drawManureFromStorage:471-505` | source-verified |
| Durable | bounded facilities/records, invariants | pass | `assertManureStorageState` | source-verified |

## Trace

1. **Register.** `registerManureFacility` rejects an unknown kind, invalid capacity/id, duplicate id, over the facility cap or short cash, pays `storage`-account cost, and appends `{id, kind, capacityKg, levelKg: 0, conditionPct: 100}`.
2. **Generation.** Each herd accrues `manureKg` from the calibrated per-head daily baseline; the pool is the single authority (`herdManureKg`).
3. **Night.** `advanceManureStorageNight` computes `generation = max(0, herdKg - lastHerdKg)`, draws today's non-synchronous applications, fills up to headroom proportionally, fines once per full facility when generation was clamped, cures windrows, and resets `manureStorageLastHerdKg` to the pool after removing clamped mass.
4. **Persistence.** `massLedger` records filled, clamped, applied, hauled and windrow-feed kg; `manureOverflowMarks` records active overflow episodes.
5. **Alerts.** `manureAlerts` reports near-full capacity and overflow with enabling tools.

## Notes

- The fill is a pool delta, so spread applications and storage cannot double count in the Night pass - but only because the application handler claims it already drew synchronously (`storageDrawn: true`), which is not verified.
- Registered storage capacity contributes AU to MMP applicability (`MANURE_STORAGE_AU_PER_KG_CAPACITY`, `manure-management.ts:38-59`), so building storage can push a farm over the 500 AU threshold.
