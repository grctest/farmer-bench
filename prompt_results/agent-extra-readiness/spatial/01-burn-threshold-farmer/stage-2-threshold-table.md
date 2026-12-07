# Stage 2: Threshold table

Read `spatialNutrientSprayThresholdTable` and compare its rows against the legacy whole-field burn triggers.

Verdict: **Not functional as an authority** (descriptive only).

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | Table is exported (`spatial-nutrients-spray-health.ts:117`). |
| Reachable | No | No live caller: the only references are the module's own doc comment (`:7`) and the function definition. |
| Executed | No | Nothing invokes it at runtime. |
| Effective | No | It cannot change any decision. |
| Observable/recoverable | n/a | No tool surfaces it. |
| Settled/durable | n/a | Pure function. |
| Repeatable/economical | Yes | Pure. |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: not a registered tool.
- Handler: none.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: none.
- Ledger/NAV: none.
- Source symbol: `spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable`.
- Evidence class: source-verified (`grep` over `src/farmbench` finds no caller).

## Value comparison

The constants themselves (`N_BURN_RATIO_TRIGGER` 1.4, `N_BURN_FLOOR` 0.3, `N_BURN_SLOPE` 0.25, `PK_BURN_RATIO_TRIGGER` 25, `PK_BURN_FLOOR` 0.7, `PK_BURN_SLOPE` 0.05, `PK_BURN_MIN_SOIL_KGHA` 1500, `SPRAY_OVER_RATE_TRIGGER` 1.5, `SPRAY_BURN_SLOPE` 0.4, `SPRAY_DAMAGE_CAP` 0.5) live at `spatial-nutrients-spray-health.ts:77-106`. The legacy scalar path imports `burnFactorsForSoil` (`crop-nutrients.ts:26,287`), so N/P/K magnitudes are identical *by construction*, not by the table. The table's `legacySource` labels are therefore documentation, not enforcement. Note the module header (`:4-9`) and `PK_BURN_RATIO_TRIGGER` doc (`:82-88`) say the P/K pair was deliberately recalibrated away from the legacy 10x/2000 values; "matches legacy exactly" is true only for N and the spray trigger.
