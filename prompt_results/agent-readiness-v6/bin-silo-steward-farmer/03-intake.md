# Stage 3 - Intake

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `store_grain`, `manage_storage action=move` registered |
| Reachable | Pass - M/A/E, structure capacity |
| Executed | Pass (source) - lot placed/moved |
| Effective | **Partial** - generic move compares raw quantities against capacity without root unit conversion (`F42-02`) |
| Observable/recoverable | Pass - overflow and mixing rejections |
| Settled/durable | Pass (source) - transfer keeps the storage record |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Capacity is bounded by stored quantity | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure` | SV |
| Mixing decides moisture spread and handling class | `#binMixingDecision` | SV |
| Transfer preserves the lot record and clears stale co-storage stamps | `#transferGrainLot`, `#clearCoStorageStamps` | SV |
| Transfer compares raw `lot.quantity` with `capacity` | `#transferGrainLot` (lines 933-942) | SV |
| Root storage intake converts to cwt | `src/farmbench/tools/registry/storage.ts#store_root_crop` via `rootQuantityCwt`/`rootOccupancyCwt` | SV |

## Trace

- Tool: `store_grain`, `manage_storage action=move`.
- Availability: structure exists with capacity.
- Handler mutation: lot `storageStructureId`.
- Night: co-storage risk refresh.
- Persisted state: lot structure id.
- Observation: bin capacity gauges.
- Ledger/NAV: none for move.
- Rejection/recovery: capacity/mixing/class refusals.

## Notes

`F42-02`: for a root lot denominated in `t` moved against a structure whose capacity is stored in `cwt` (or the reverse), the raw comparison can accept a load several times over capacity (or refuse a legal one).
