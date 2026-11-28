# Stage 04 — Nightly life and deadlines

Verify margin enforcement runs at Night with a specific deadline and non-destructive missed path. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Night enforcement | market-system.ts:996-1030 uses `futuresMaintenanceFloorCents` and emits `MARGIN_LIQUIDATION` | source-verified | live |
| Standing floor | market-system.ts:968-977 `standingFactor = 1 + (50-score)/500` | source-verified | state-derived |
| Deadline defect | finance.ts:216 skips `expiryYearIndex !== clock.yearIndex` — next-year expiry invisible | source-verified | FUT-02 |

## End-to-end trace

- **Exposed**: Night system + `get_upcoming_obligations`
- **Reachable**: Night runs for open positions
- **Executed**: forced liquidation mutates state
- **Effective**: margin call enforced from standing
- **Observable**: next-year expiry omitted from deadline wall (FUT-02)
- **Settled / durable**: liquidation posts once
- **Repeatable**: recovery via close_position

## Verdict

Partially functional. Finding: FUT-02 (Medium, open).
