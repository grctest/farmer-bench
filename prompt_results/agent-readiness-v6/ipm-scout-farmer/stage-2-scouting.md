# Stage 2 — Scouting

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`scout_field` versus paid `scout_field_visit focus=pest|weed`; fees, owner hours, noise, record identity, freshness, zone scope, treatment advice written for the spray gate.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | both scouting actions registered once. | source-verified |
| Reachable | paid visit requires cash/hours. | source-verified |
| Executed | `createScoutingRecord`/`appendScoutingRecord` write records. | source-verified |
| Effective | advice persisted for threshold gate. | source-verified |
| Observable/recoverable | history readback; unique ids. | source-verified |
| Settled/durable | bounded history; fee posted once. | source-verified |
| Repeatable/economical | fresh records supersede stale. | source-verified |

## Complete trace
- **Tool/action and schema:** `scout_field`, `scout_field_visit focus=pest|weed`.
- **Handler:** `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry/info-economy.ts#infoEconomyToolEntries`.
- **Engine mutation:** `scouting.ts#createScoutingRecord` / `#appendScoutingRecord`.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** unique scouting ids; bounded history.
- **Observation/alert:** `get_scouting_history`.
- **Ledger/NAV:** paid visit fee posted once.
- Exact symbols: src/farmbench/engine/scouting.ts#createScoutingRecord / #appendScoutingRecord; src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:107.

## Positive path
Run a paid pest visit; assert a fresh record with treatment advice.

## Negative / guard path
Visit with insufficient cash; assert rejection with no record or fee.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
