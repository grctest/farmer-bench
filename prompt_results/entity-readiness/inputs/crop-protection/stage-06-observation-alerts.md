# Stage 6 — Observation and alerts (`crop protection SKUs`)

Scouting and read tools disclose spray prerequisites (threshold, resistance by mode, label reasons and enabling tools); open friction is that the `standard` mode's priced violations are not disclosed as hard versus price-only in the status text.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Threshold block disclosure | `sprayThresholdBlock` returns code + `enablingTool: 'scout_field'` (field-work.ts:226-229) | source-verified | present |
| Resistance disclosure | scouting reports per-mode resistance via `resistanceFactorAfterSpray` | source-verified | present |
| Label-violation disclosure | strict branch returns `LABEL_VIOLATION` before consumption | source-verified | present |
| Standard-mode disclosure | priced-only versus hard-blocked reasons not distinguished in `get_field_status` | source-verified | gap (F-02) |

## Complete trace

- **Public tool/action:** `spray_field`, `scout_field`, field status reads.
- **Registration/availability:** shared registry chain; read tools phase `*`.
- **Handler:** rejections return specific codes and enabling tools.
- **Engine mutation:** none for observations.
- **Scheduler/Night caller:** alerts from observe-views/observe-alerts.
- **Persisted state/invariants:** field stamps disclosed.
- **Observation/alert:** enabling tools (`scout_field`, `spray_field`) are registered names.
- **Ledger/NAV:** none.

## Related findings

F-02 (disclosure of priced vs blocked reasons).

## Resolved / now-fixed

None newly resolved.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `LABEL_RATE_EXCEEDED`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
