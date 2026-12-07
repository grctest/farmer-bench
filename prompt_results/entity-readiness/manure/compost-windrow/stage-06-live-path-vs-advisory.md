# Stage 6 - Live path versus advisory

## Verdict: fully functional

All three compost helpers are live tool handlers and the cure transition is a
live Night pass; none is merely re-exported.

## Evidence matrix

| Symbol | Live caller | Status | Source | Evidence |
| --- | --- | --- | --- | --- |
| `buildCompostPile` | `manage_manure action:pile` | live | `registry/manure-storage.ts:215-240` | source-verified |
| `turnCompost` | `manage_manure action:turn` | live | `registry/manure-storage.ts:241-256` | source-verified |
| `applyFinishedCompost` | `manage_manure action:apply` | live | `registry/manure-storage.ts:257-278` | source-verified |
| cure transition | `advanceManureStorageNight` (Night composer) | live | `manure-storage.ts:625-676`; `finance-system.ts:198` | source-verified |
| `applySoilAmendment` | `applyFinishedCompost` and `apply_soil_amendment` | live | `soil-amendments.ts:221` | source-verified |

## Trace

- `applyFinishedCompost` delegates to `applySoilAmendment` (the same engine path as the crop amendment tool), so the compost outlet is not a parallel nutrient ledger.
- `manureStorageSafe` and `manureReconciliation` are live elsewhere (see the stockpile audit); the prompt's "no production callers" premise is stale.
