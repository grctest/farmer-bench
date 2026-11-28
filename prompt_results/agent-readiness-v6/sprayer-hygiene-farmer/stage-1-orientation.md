# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`manage_sprayer action=status`, `get_field_status`, `get_spray_stop_status`, `get_notices`; residue, storage expiry, contamination, REI/PHI, work windows and enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | named read/status tools registered once; status action in `sprayerHygieneToolEntries`. | source-verified |
| Reachable | reads are phase `'*'`; no hidden prerequisite. | source-verified |
| Executed | status reads project `hygieneFor(state)` with no mutation. | source-verified |
| Effective | `sprayerHygieneAlerts` reports residue and expired stock. | source-verified |
| Observable/recoverable | alerts carry `id`, `severity`, `kind:'event'`; `buildObservation` surfaces them. | source-verified |
| Settled/durable | read-only; no cash effect. | source-verified |
| Repeatable/economical | repeated reads stable. | source-verified |

## Complete trace
- **Tool/action and schema:** `manage_sprayer action=status`, `get_field_status`, `get_spray_stop_status`, `get_notices`.
- **Registration/availability:** `tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; reads phase `'*'`.
- **Handler:** `hygieneFor` returns the optional seam; `sprayerHygieneAlerts` derives notices.
- **Engine mutation:** none (read path).
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `assertSprayerHygieneState` bounds machine/rinsate/notice/storage records.
- **Observation/alert:** `sprayerHygieneAlerts:644` emits residue/expiry alerts.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/engine/sprayer-hygiene.ts#hygieneFor:120 / #sprayerHygieneAlerts:644; src/farmbench/engine/observe.ts#buildObservation.

## Positive path
Register a machine, then read status and field/spray-stop to plan a clean changeover.

## Negative / guard path
Read status before any registration; assert read-only, empty-hygiene result with no mutation.

## Findings raised in this stage
L-36-8 (Low, dead `residueTestFromLot`) is noted here but tracked in `findings-and-fixes.md`.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
