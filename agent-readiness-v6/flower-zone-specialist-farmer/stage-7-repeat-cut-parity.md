# Stage 7 — Repeat-cut parity (flower-zone specialist)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** schedule a second cut in every zone and compare counts, grade, and lot structure across zones under the same seed; verify parity or an explained zone-specific cause rather than a first-cut-only implementation.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | One harvest work-order shape. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | No cut-number key. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/engine/crop-zones.ts#harvestZone:822`; `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209` | source-verified | Per-zone fan-out, single terminal settlement. |
| Engine mutation | `src/farmbench/engine/phenology.ts#createCropStand:293`; `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor:170` | source-verified | No cut/regrowth field; per-zone yield factor exists. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | Multiple orders possible. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | No cut counter. |
| Observation | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:484` | source-verified | No cross-zone parity view. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | One posting per harvest. |

## Positive path

`harvestZone:822` can schedule multiple harvest work orders across zones under `runScheduler:599`, and `fieldZonesYieldFactor:170` provides an explained zone-specific cause for yield differences. The infrastructure for a parity comparison exists for catalog crops.

## Negative / guard path

No second cut can occur: `applyHarvestCompletion:1209` settles harvest terminally, `createCropStand:293` has no cut counter or regrowth, and `TOOL_ARG_KEYS_BY_NAME:226` has no cut-number key. With no flower stand (Stage 3), a second cut in every zone is impossible. Source-derived absence is established; no dispatcher path is shown to succeed.

## Findings

- **FZ-03 (Critical):** no zone cut counter — see [findings-and-fixes.md](findings-and-fixes.md). No stage-unique additional finding.
