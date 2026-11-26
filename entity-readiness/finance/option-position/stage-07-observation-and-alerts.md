# Stage 7 — Observation and alerts (option position)

Verdict: **partial** — `get_options` discloses position/mark values, but neither it nor `buildObservation` publishes expiry, next enabling tool, or a margin-call deadline. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `get_options` returns positions, intrinsic/mark values, mark source | source-verified | `advanced-systems.ts:196-226` | pass |
| `buildObservation` alerts/notices validated | source-verified | `observe.ts:338-341` | pass |
| `get_futures_positions` style enabling tool on option read | source-verified | `quotes.ts:...` (`enablingTool: 'close_position'`) | n/a |
| `get_options` names `settle_option` | source-verified | absent | **fail (F-09)** |
| Option expiry in `namedDeadlines` | source-verified | `observe-alerts.ts:378` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** `get_options`, `get_observation`.
- **Registration/availability:** phase `*`.
- **Handler:** `buildObservation`, `get_options`.
- **Engine mutation:** none.
- **Scheduler/Night:** nightly marks reflected in `markDay`/`markSource`.
- **Persisted state/invariants:** persisted reads re-run invariants.
- **Observation/alert:** `OPTION_AUTO_SETTLED` notice exists, but expiry/margin call are not named deadlines.
- **Ledger/NAV:** no divergence.
- **Fix refs:** F-09.
