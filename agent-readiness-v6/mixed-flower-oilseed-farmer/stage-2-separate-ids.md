# Stage 2 — Separate IDs (mixed flower + oilseed sunflower)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** verify distinct crop ids, stand ids, and lot ids for flowers versus sunflower; trace `CROP_IDS`, `varietiesForCrop`, and provenance. Record the missing flower crop id and flower lot-id namespace as findings.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | No flower tool. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/engine/phenology.ts#createCropStand:293` | source-verified | Stand id minted per planted crop. |
| Engine mutation | `src/farmbench/engine/varieties.ts#varietiesForCrop:189`; `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre:193` | source-verified | Sunflower rows exist; flower rows absent. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Globally unique ids, but no enterprise namespace. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | One NAV, no per-enterprise split. |

## Positive path

IDs are unique at the engine level: `createCropStand:293` assigns a stand id, `assertStateInvariants:102` enforces uniqueness across all id collections, and `assertHistoryAndGradedLots:1910` bounds lot provenance. Sunflower has its own crop id and variety rows.

## Negative / guard path

There is no second enterprise id to separate: `CROP_IDS:43-59` has one `sunflower` id (oilseed) and no flower id, `varietiesForCrop:189` returns no flower rows, and no lot-id prefix or namespace distinguishes a flower bunch from a sunflower pound lot. A shared generic path that cannot tell the two products apart is a defect, not evidence of separation. No flower provenance lineage can be minted.

## Findings

- **MS-01 / MS-02 (Critical):** add a flower crop id and a flower lot-id namespace (e.g. prefix) at `src/farmbench/catalog/schemas.ts#CROP_IDS:43` and `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; see [findings-and-fixes.md](findings-and-fixes.md).
