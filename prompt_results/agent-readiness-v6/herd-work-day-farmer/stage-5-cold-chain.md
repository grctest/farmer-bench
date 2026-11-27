# Stage 5 — Cold chain (herd-work day)

**Stage verdict:** Fully functional.

**Scope:** `advanceHerdWorkNight` warming the fridge without power into `vaccineEfficacy`; `husbandry_task task=vaccinate`, `run_herd_diagnostic kind=vaccinate`, `manage_herd_work action=status`; grid/generator provenance and power recovery.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, `src/farmbench/tools/registry/herd-work.ts` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`task`, `pathogen`, `kind`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to handlers. |
| Handler | `src/farmbench/tools/registry/animal-care.ts` (286–294), `src/farmbench/tools/registry/herd-work.ts` (181) | source-verified | Uses `vaccineEfficacy`. |
| Engine mutation | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (438–450), `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`, `src/farmbench/engine/herd-health-programme.ts:192` | source-verified | Fridge warms only without power. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified | Owner-only Night path runs. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts` | source-verified | Fridge state bounded. |
| Observation | `src/farmbench/tools/registry/foundation.ts` (240–242) | source-verified | Fridge temp/excursions published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Vaccine/energy costs post. |

## Positive path

`advanceHerdWorkNight` now materializes the fridge on first cold-chain risk or during an outage (herd-work.ts:438–450), warms it without power, lowers `vaccineEfficacy`, and `husbandry_task vaccinate` applies the efficacy roll (animal-care.ts:286–294); power recovery is exposed through `get_power_status`/`refuel_generator` with named alerts.

## Negative / guard path

A never-mustered farm with a power outage can no longer report a perfect fridge forever (the v4 no-op-on-absent-seam gap is closed). There is still no public `manage_fridge` action, but none is needed because efficacy derives from power/fridge state. No stage-specific defect source-verified.

## Findings

None.
