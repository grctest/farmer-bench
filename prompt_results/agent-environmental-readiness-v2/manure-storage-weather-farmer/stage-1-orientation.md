# Stage 1 - Orientation

Question: does status expose design capacity, freeboard, fill fraction, MMP cadence and turn-due state?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Tool exists and registered | Yes, `manage_manure` | `src/farmbench/tools/registry.ts:162`; `src/farmbench/tools/registry/manure-storage.ts:85` | source-verified |
| Design capacity | Yes, `capacityKg` per facility | `src/farmbench/tools/registry/manure-storage.ts:137-152` | source-verified |
| Freeboard | Yes, `freeboardKg` | `src/farmbench/tools/registry/manure-storage.ts:147-150` | source-verified |
| Fill fraction | Yes | `src/farmbench/tools/registry/manure-storage.ts:143-146` | source-verified |
| Days to full | Yes | `src/farmbench/tools/registry/manure-storage.ts:151` | source-verified |
| MMP cadence | Yes, full `mmpCadenceView` | `src/farmbench/tools/registry/manure-storage.ts:166`; `src/farmbench/engine/manure-storage.ts:1233-1293` | source-verified |
| Turn-due state | Yes, `turnDue` ids and windrow `turnCount`/`cured` | `src/farmbench/tools/registry/manure-storage.ts:154-169` | source-verified |
| Alerts | Ids only, not messages/severity | `src/farmbench/tools/registry/manure-storage.ts:170` | source-verified |
| Facility condition / overflow marks / mass ledger | Not exposed | `src/farmbench/engine/manure-storage.ts:117-123,164-178` | source-verified |
| Daily generation vs Night fill are labelled | Yes, two estimators | `src/farmbench/tools/registry/manure-storage.ts:130-136` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_manure`, phase `M/A/E`, actions register/status/haul/sell/pile/turn/apply (`src/farmbench/tools/registry/manure-storage.ts:81-283`).
- **Registration / availability:** `manureStorageToolEntries` (`registry.ts:162`).
- **Handler:** `status` branch (`manure-storage.ts:124-173`).
- **Engine mutation:** none for status.
- **Scheduler / Night caller:** not applicable for the read.
- **Persisted state / invariants:** reads `extendedSystems.manureStorage` (`src/farmbench/engine/manure-storage.ts:172-185`).
- **Observation / alert:** `manureAlerts` (`:1127-1214`), MMP cadence alert (`:1180-1189`).
- **Ledger / NAV:** none for the read.
- **Source symbol:** `manureStorageToolEntries` (`src/farmbench/tools/registry/manure-storage.ts:81`), `mmpCadenceView` (`src/farmbench/engine/manure-storage.ts:1233`).
- **Evidence class:** source-verified.

## What works

The agent can see capacity, level, fill fraction, freeboard, days-to-full, windrow turn/cure state, this-year vs total hauls against the 24 cap, and full MMP cadence (plan filed, anniversary day, due/overdue years, quoted penalty). Two generation estimators are explicitly labelled so status is not mistaken for settlement.

## What is broken or missing

- Alerts are published only as ids, so the agent cannot read severity or the message without guessing from the id.
- Facility `conditionPct`, overflow marks and the mass ledger are not surfaced; the agent cannot audit the mass balance from the tool.

## Fixes

- Return full alert objects (id, severity, message, enabling tool) instead of ids.
- Publish `conditionPct`, `overflowMarked` and the mass ledger in status so export/apply reconciliation is visible.
