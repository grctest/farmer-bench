# Gate 6 — Observable and actionable (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Status tool | `get_perennial_status` returns per-block `yearsToBearing`, `salvageValueCents`, `costVsRealizableValue`, `paybackBeyondHorizon`, `horizonWarning` (`registry/perennial-blocks.ts:525-586`) | source-verified | Pass |
| Profile tool | `get_perennial_profiles` discloses care windows, bearing age, `noMonetizationPath` (`registry/perennial-blocks.ts:468-512`) | source-verified | Pass |
| Compact view | `perennialBlockView` exposes age, years-to-bearing, load, stand health, last care years, `nextTool` (`perennial-blocks.ts:1327-1367`); wired into observability (`registry/observability.ts:540-543`) | source-verified | Pass |
| Alerts | `perennial:prune:<fieldId>` and `perennial:thin:<fieldId>` with `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool`, severity `late > 30` (`perennial-blocks.ts:1425-1453`) | source-verified | Pass |
| Alert surfacing | Included in `buildObservation` views (`observe-views.ts:3401`) and counted in status (`registry/perennial-blocks.ts:581`) | source-verified | Pass |
| Harvest alert | Fires only after `day > thinEndDay` for a bearing block with no real harvest (`perennial-blocks.ts:1494-1515`) | source-verified | Pass |
| Frost/disease alerts | `perennial:frost`, `perennial:disease` with recovery tool (`1455-1493`) | source-verified | Pass |

## Window arithmetic (grape: prune days 345–60 wrap; thin days 110–170)
`daysPastWindow` (`perennial-blocks.ts:1386-1392`) returns 0 inside the wrap window; e.g. day 200
is 140 days past the day-60 prune end, so prune severity is `high`. The prune alert is emitted
*outside* the window too (before it opens), with `nextOpenDay` pointing forward.

## Gate verdict
**Pass.** Overdue care, windows, ids and enabling tools are disclosed before irreversible loss.
Caveat: the harvest alert is the only notice for a skipped harvest, and no persisted marker
accompanies it (see Gate 5).
Enhancement pass caveats: `nextOpenYearIndex` is one year late for the wrap prune window (at day
200 it reports next year, but the window reopens at day 345 of the current year - NEW-05), and
`nextTool` advertises harvest on a juvenile block (NEW-04).
