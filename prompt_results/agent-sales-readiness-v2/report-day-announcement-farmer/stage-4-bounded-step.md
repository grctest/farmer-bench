# Stage 4 - Bounded step

Question: does `reportStepBps` produce a seeded step within the published band on each report day?

## Verdict

Fully functional. The step is a stateless seeded draw mapped symmetrically into `[-band, +band]`, with the band resolved from the report table when omitted.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Function | `market-rhythm.ts#reportStepBps` (71-86) | source-verified | Pass |
| Band resolution | `bandBps ?? MARKET_REPORTS.find(id)?.bandBps`; unknown report throws (77-83) | source-verified | Pass (F02-3 resolved) |
| Seeded draw | `uniform(seed, 'markets.report', day, 'report:<id>', 0)` (84) | source-verified | Pass |
| Bounded output | `Math.round((draw - 0.5) * 2 * band)` lies in `[-band, band]` (85) | source-verified | Pass |
| Deterministic | Stateless RNG; same seed/day/id -> same bps | source-verified | Pass |
| Isolated stream | `markets.report` is separate from the evening-close `markets` stream | source-verified | Pass |
| Applied once | `appliedReports` key `${reportId}@${yearIndex}` (201-206, 245-248) | source-verified | Pass |
| Auditable | `appliedReportBps` persisted per report-year (249-252) | source-verified | Pass |

## Trace

The draw is addressed by seed, the dedicated `markets.report` stream, the report day and the report id, so it cannot perturb the evening path and repeats exactly on replay. The band comes from the same table the calendar publishes, so an omitted band still yields an in-contract magnitude and an unknown id fails instead of drawing an arbitrary range. The applied bps are persisted for audit alongside the applied-report keys.

## Findings

None at this stage.
