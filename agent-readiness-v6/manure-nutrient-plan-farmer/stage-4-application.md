# Stage 4 — Application (manure / nutrient plan)

**Stage verdict:** Partially functional.

**Scope:** `apply_manure` (`*`, mutation blocked during non-interactive Night) with `field_id`, `herd_id`, `manure_kg`, `application_method`; optional incorporation, water-class, setback, snow/frozen-ground, AU-capacity and emergency-variance arguments; free will with reduced efficacy and inspection exposure.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/manure.ts#manureToolEntries` (`apply_manure` at 635–640) | source-verified | `*`, description enumerates required/optional inputs. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (519–529), `COMMON_TOOL_ARG_KEYS` (231–233,382–385,603) | source-verified | `manureKg`/`manure_kg`, `field_id`, `herd_id`, `application_method` globally exposed; no explicit required-field schema. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to handler; handler validates required args. |
| Handler | `src/farmbench/tools/registry/manure.ts` (199–209,455–490) | source-verified | `manureKg`/`manure_kg` alias, setback from field state. |
| Engine mutation | `src/farmbench/engine/manure-application.ts#validateManureApplicationRecordUnits`, `#calculateManureNutrients`, `#manureSetbackCheck`, `#manureWinterSpreadAssessment`, `#manureIncorporationTiming` | source-verified | Gross records and efficacy scaling. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Storage consumed Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` | source-verified | Application records bounded. |
| Observation | `src/farmbench/engine/observe-views.ts` (`get_field_status`) | source-verified | Field distance fields not published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Violations/violation notices, no modeled labor/machinery cost. |

## Positive path

`apply_manure` derives nutrients via `calculateManureNutrients`, applies setbacks/winter/incorporation efficacy factors, records violations through `recordViolation`, and applies gross-vs-efficacy-scaled nutrients once; catalog profile/unit validation is in place.

## Negative / guard path

`manureSetbackCheck` is fed `field.distanceToWaterM/distanceToWellM/distanceToHouseM` from static field state (manure.ts:472–481) with no agent-controlled distance arguments, so a correct agent cannot choose a compliant buffer where the field record lacks distances. The winter split for liquid CFO manure remains opt-in inputs (`snow_cover_cm`/`ground_frozen`/`animal_unit_capacity`), and there is no hand-written `inputSchema` enforcing required fields at schema level.

## Findings

- MF-04 (Medium): setbacks read static field state — [findings-and-fixes.md](findings-and-fixes.md).
- MF-07 (Low): winter split still opt-in — [findings-and-fixes.md](findings-and-fixes.md).
- MF-09 (Low): no explicit `apply_manure` required-field schema — [findings-and-fixes.md](findings-and-fixes.md).
