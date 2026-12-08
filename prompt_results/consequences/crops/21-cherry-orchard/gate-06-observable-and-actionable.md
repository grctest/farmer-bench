# Gate 6 — Observable and actionable (cherry orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Status tool | `get_perennial_status` (`registry/perennial-blocks.ts:515-589`): `yearsToBearing`, `salvageValueCents`, `costVsRealizableValue`, `paybackBeyondHorizon`, `horizonWarning` | source-verified | Pass |
| Profile tool | `get_perennial_profiles` (`registry/perennial-blocks.ts:468-512`) | source-verified | Pass |
| Compact view | `perennialBlockView` (`perennial-blocks.ts:1327-1367`) at `registry/observability.ts:540-543` | source-verified | Pass |
| Alerts | `perennial:prune:<id>`, `perennial:thin:<id>` with window, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool`, severity `late>30` (`1425-1453`) | source-verified | Pass |
| Alert surfacing | `observe-views.ts:3401`; counted (`registry/perennial-blocks.ts:581`) | source-verified | Pass |
| Harvest alert | After `day > thinEndDay` when bearing and unharvested (`1494-1515`) | source-verified | Pass |
| Frost/disease alerts | `perennial:frost`, `perennial:disease` (`1455-1493`) | source-verified | Pass |

## Window arithmetic (cherry: prune 355–65, thin 105–165)
`daysPastWindow` (`1386-1392`) is 0 inside the wrap window; e.g. day 200 → 135 days past prune
end → `high`. `yearsToBearing` is `5 - age`, so the horizon warning is honest for years.

## Gate verdict
**Pass.** Overdue care, windows, ids and enabling tools are disclosed; the five-year horizon is
explicitly warned rather than faked.
Enhancement pass caveats: `nextOpenYearIndex` is one year late for the wrap prune window (at day
200 it reports next year, but the window reopens at day 355 of the current year - NEW-05), and
`nextTool` advertises harvest on a juvenile block (NEW-04).
