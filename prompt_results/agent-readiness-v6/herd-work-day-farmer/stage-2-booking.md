# Stage 2 — Booking (herd-work day)

**Stage verdict:** Partially functional.

**Scope:** `manage_herd_work action=schedule` with `herdId`/`herd_id`, `kind` and optional `day`; `trim` → `hoof_trim` alias, closed kinds `hoof_trim`/`weigh`/`drench`, price/due-day validation, session identity, and whether booking creates a scheduler order or only a muster record.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` | source-verified | M/A/E, livestock-only gate. |
| Provider schema / aliases | `src/farmbench/tools/registry/herd-work.ts` (`trim`→`hoof_trim`, `sessionId`/`session_id`), `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Aliases handled. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to schedule handler. |
| Handler | `src/farmbench/tools/registry/herd-work.ts` (17) | source-verified | Calls `scheduleHerdWorkDay`. |
| Engine mutation | `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` (139–200), `#HERD_WORK_KINDS` (33–35) | source-verified | Prices, day 1..365 check, session id, ledger posting. |
| Scheduler / Night caller | `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` (126–137), `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` | source-verified | Capacity checked at completion, not booking. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts` | source-verified | 24-session cap. |
| Observation | `src/farmbench/engine/herd-work.ts#herdWorkAlerts` | source-verified | Due-session notices. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Booking debits `labor`, credits `cash`. |

## Positive path

`scheduleHerdWorkDay` validates kind/day/cash and the 24-session cap, debits the priced labor cost through `postLedgerEntry`, and writes a unique `HERDWORK-*` session with `scheduledDay`/`scheduledYearIndex` (herd-work.ts:139–200); `trim` normalizes to `hoof_trim`.

## Negative / guard path

Booking writes only a muster record in `extendedSystems.herdWork.sessions`; no scheduler work order is created and no Night path auto-activates the session at its due day. Completion remains a separate direct `manage_herd_work action=weigh/drench/trim` call (gated by `herdWorkCompletionGate`), so a correct agent must remember to trigger it.

## Findings

- HW-01 (Medium): booking does not queue a scheduler order — [findings-and-fixes.md](findings-and-fixes.md).
