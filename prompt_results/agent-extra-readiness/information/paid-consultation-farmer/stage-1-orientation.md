# Stage 1: Orientation

Do `buildObservation` and the info reads surface specialists, fees, confidence scopes and the enabling request tool?

- Stage gate: Exposed + Reachable
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Specialists, fees, lags, accuracy, bias listed | Pass | `tools/registry/consultation.ts:192-203` maps `SPECIALISTS` |
| Topics per specialist listed | Pass | `tools/registry/consultation.ts:201` uses `SPECIALIST_TOPICS` |
| Usage / budget shown | Pass | `consultation.ts:209-213` |
| Pending and ready replies surfaced | Pass | `observe-views.ts:3412` spreads `consultationAlerts(state)` |
| Alerts name an enabling tool | Pass | `consultation.ts:1354`, `:1373`, `:1399` |

## Trace

- Tool/schema: `manage_consultation action=status`.
- Registration/availability: `tools/registry/consultation.ts:39`.
- Handler: status branch `consultation.ts` registry `:185-239`.
- Engine mutation: read-only.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `extendedSystems.consultations.requests`.
- Observation/alert: `consultationAlerts` (`engine/consultation.ts:1330`).
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry/consultation.ts:192`
- Evidence class: source-verified

## What works

The agent can see, before spending, every specialist's price, lag, accuracy, bias, conflict flag and permitted topics, plus how many requests it has already used.

## What is broken or missing for an AI agent

Nothing material. The status readout's per-specialist count is all-time (see [F06-01](findings-and-fixes.md#f06-01)), which is a display detail, not a block.
