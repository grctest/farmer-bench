# Stage 2 - Daily generation and storage dynamics

## Verdict: fully functional (shared storage seam)

The MMP reads animal units from the same storage seam; storage capacity changes
MMP applicability, and the storage Night pass persists across ticks and the year
boundary. The MMP itself has no independent mass.

## Evidence matrix

| Gate | Mechanism | Source | Evidence |
| --- | --- | --- | --- |
| Effective | storage capacity -> AU | `manure-management.ts:38-59,246-248` | source-verified |
| Executed | storage Night fill | `manure-storage.ts:558-700`; `finance-system.ts:198` | source-verified |
| Durable | levels and mass ledger survive ticks | `manure-invariants.ts:322` | source-verified |

## Trace

- `MANURE_STORAGE_AU_PER_KG_CAPACITY` is the single kg->AU authority, so the same
  capacity that fills at Night also drives the MMP threshold and the
  construction-review quote (`manure-management.ts:38-59`).
- Herd animal units are computed separately and `effectiveAnimalUnits =
  max(animalUnitCapacity, herdAnimalUnits)` (`manure-management.ts:249-257`).
- This stage shares its mechanics with the stockpile audit; the MMP-specific
  consequence is that registering storage is the fastest way to cross 500 AU.
