# Stage 1 - Orientation

Question: does a tool expose the four report days and the current phase clock before any sale is decided?

## Verdict

Fully functional. `manage_markets action=calendar` returns all four reports and the upcoming alert ids; `get_input_market` returns the persisted rhythm status with applied reports and the next report day. The observation also carries a market-rhythm alert slice in the seven days before a report.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Report calendar tool | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` `manage_markets` action `calendar` (70-78): `{reports: MARKET_REPORTS, alerts}` | source-verified | Pass |
| Rhythm status in the input-market read | `markets.ts#get_input_market` line 2045 `rhythm: marketRhythmStatus(state)` | source-verified | Pass |
| Status content | `market-rhythm.ts#marketRhythmStatus` (152-180): `enabled`, `source`, `appliedReports`, `nextReport {id, day, daysUntil}` | source-verified | Pass |
| Phase clock | `state.clock` is in every observation and every tool result envelope; the four phases are `clock.ts#PHASES`/`#PHASE_WINDOWS` | source-verified | Pass |
| Upcoming-report alerts | `market-rhythm.ts#marketRhythmAlerts` (312-334) merged into alerts at `observe-views.ts:4420` | source-verified | Pass |
| Observation slice | `observe-views.ts:4746,5160` publishes the raw rhythm seam (`appliedReports`, `appliedReportBps`) | source-verified | Pass |
| `manage_markets` has no `status` action | Switch handles enable/calendar/bid/weight (63-271) | source-verified | Friction (RD-05) |

## Trace

Before selling, the agent can ask for the report calendar (four ids, days, crops, band bps), read whether rhythm is enabled and which reports already applied, see the next report day and its distance, and receive a low-severity alert within seven days. The phase clock is always present in the envelope. The only gap is that the rhythm status is not available from `manage_markets` itself - it lives on `get_input_market` - and the observation publishes the raw seam rather than the derived next report.

## Findings

- **RD-05 (Low)** - rhythm status not exposed by the tool that owns it; observation carries only the raw seam. See [findings-and-fixes.md](./findings-and-fixes.md#rd-05).
