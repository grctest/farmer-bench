# Stage 7 — Observation and alerts (postharvest lines)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Status tool | `get_postharvest_status` is read-only, phase `*`, single registration | `tools/registry/crop-animal-expansion.ts:129–187` |
| Capacity | `capacityRemainingKgByLine` computed from `POSTHARVEST_LINES[kind].capacityKgPerDay` minus today's kg | lines 151–160 |
| Batch/age/life | `gradedLots[]` includes `gradeAgeDays`, `shelfLifeDays`, `spoiled`, `enablingTool:'sell_direct'` | lines 161–183 |
| Alerts | Packhouse capacity alert and graded-lot age alert | `engine/observe-alerts.ts:1456`, `:1485–1486` |
| Spoilage alert | Value-added spoilage alert names `get_value_added_status` | `observe-alerts.ts:1423` |
| Next tool | Enablement hints map lot ids to `get_value_added_status`/`sell_direct` | `observe-alerts.ts:2327`, `crop-animal-expansion.ts:181` |
| Observation | `buildObservation` projects alerts/deadlines/opportunities | `engine/observe.ts#buildObservation` (committed design in `lat.md/tools.md`) |

## Complete trace

- **Tool/schema**: `get_postharvest_status` takes no arguments; profile and capacity tables are engine-derived.
- **Available in all phases**: phase `*`; provider-visible as an ordinary read.
- **Handler/engine mutation**: none (read-only).
- **Scheduler/Night**: nightly spoilage changes the `spoiled` flag that the status and alerts read.
- **Persisted state/invariants**: reads `extendedSystems.postharvest.lines/processedKg` and `-GRADED` inventory lots.
- **Observation/alert**: exact disclosed fields above; no hidden capacity or hidden shelf life.
- **Ledger/NAV**: no bookkeeping at observation.
- **Evidence limitation**: no runtime probe; alert rendering is source-verified, not observed in a session.

All applicable gates pass.
