# Gate 3 — Progressive and bounded

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery.ts#combineRotorLossPct]]`, `[[src/farmbench/engine/machinery.ts#crackedGrainDockPct]]`, `[[src/farmbench/engine/harvest.ts#combineLossFromSettings]]`, `[[src/farmbench/engine/machinery.ts#headerBreakageHazard]]` |
| Persisted state | lot loss/dockage, header condition |
| Evidence class | source-verified |

Assessment: passes. Rotor loss capped at 12% (machinery) / 25% (harvest helper),
cracked grain capped at 4% / 0.5%; header breakage hazard capped at 0.25.
Explicit clamps everywhere.
