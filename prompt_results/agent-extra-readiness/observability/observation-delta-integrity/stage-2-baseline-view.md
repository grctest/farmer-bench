# Stage 2 - Baseline view

Capture the before observation; confirm notice/work-order counts, cash, debt and NAV are present.

## Evidence matrix

| Field | Present | Source | Evidence class |
| --- | --- | --- | --- |
| `noticeCount` | Yes | `observe.ts:3255` (`state.notices.length`) | source-verified |
| `workOrderCount` | Yes | `observe.ts:3254` (`workOrders.length`) | source-verified |
| `finance.cashCents` | Yes | `observe.ts:3265` | source-verified |
| `finance.debtCents` | Yes | `observe.ts:3266` | source-verified |
| `finance.operatingLineCents` | Yes | `observe.ts:3267` | source-verified |
| `finance.navCents` | Yes | `observe.ts:3271-3273` (`options.navCents ?? terminalNavCents(...)`) | source-verified |
| `tick` for `fromTick` | Yes | `Observation` contract (`observe.ts:1983-2063`) | source-verified |

## Trace

- The full observation carries the raw counts and the ledger-derived finance block, so a delta has a complete baseline.
- `navCents` always has a value because `buildObservation` falls back to `terminalNavCents`; it is only optional at the interface level.
- No defect in this stage.
