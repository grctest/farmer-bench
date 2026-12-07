# Gate 6 — Observable and actionable (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Status tool | `get_perennial_status` (`registry/perennial-blocks.ts:515-589`) | source-verified | Pass |
| Profile tool | `get_perennial_profiles` discloses `provisional: FAST_BEARING_PERENNIAL_PROVISIONAL` (`registry/perennial-blocks.ts:499-501`) and `inHorizonSaleOutlet` (`496-497`) | source-verified | Pass |
| Compact view | `perennialBlockView` (`perennial-blocks.ts:1327-1367`) at `registry/observability.ts:540-543` | source-verified | Pass |
| Alerts | `perennial:prune:<id>`, `perennial:thin:<id>` with window, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool`, severity `late>30` (`1425-1453`) | source-verified | Pass |
| Alert surfacing | `observe-views.ts:3401`; counted (`registry/perennial-blocks.ts:581`) | source-verified | Pass |
| Harvest alert | After `day > thinEndDay` when bearing and unharvested (`1494-1515`) | source-verified | Pass |
| Frost/disease alerts | `perennial:frost`, `perennial:disease` (`1455-1493`) | source-verified | Pass |
| Provisional disclosure at sale | Sale data echoes `provisional`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` (`perennial-blocks.ts:1110-1121`) | source-verified | Pass |

## Window arithmetic (strawberry: prune 340–60, thin 90–150)
`daysPastWindow` (`1386-1392`) is 0 inside the wrap window; e.g. day 200 → 140 days past prune
end → `high`. The provisional issue is disclosed both pre-commitment and at sale.

## Gate verdict
**Pass.** Overdue care, windows, ids, enabling tools and the provisional basis are disclosed.
