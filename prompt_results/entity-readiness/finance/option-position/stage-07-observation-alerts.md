# Stage 7 - Observation and alerts

Verdict: **Pass** (source-verified). Positions, marks, margin floor and expiry are published with the next action.

## Evidence matrix

| Read | Evidence | Class |
| --- | --- | --- |
| Position list and terms | `get_options` (`src/farmbench/tools/registry/advanced-systems.ts:196`) | source-verified |
| Mark, P&L, margin floor | `src/farmbench/engine/observe-views.ts` option projection (`optionNightMark`, line ~1009) | source-verified |
| Margin call notice | `OPTION_MARGIN_CALL` from `#postOptionMarginCalls` | source-verified |
| Expiry deadline | `expiresYearIndex/expiresDay` on the position | source-verified |
| Next enabling tool | refusals name `open_option`/`borrow_operating_line`; `settle_option` is the exit | source-verified |
| Observation block | `src/farmbench/engine/observe.ts#buildObservation` market/position views | source-verified |

## Trace

Persisted positions -> `get_options`/observation; read-only.

## Gaps

The only exit named is `settle_option` (exercise/expire), which is the `OP-2` gap; observation does not disclose that a close-at-mark path is unavailable.
