# Stage 2 — Inspection

The v1 finding that inspection never changes the grade is fixed in current source: `inspectionDefectReveal` runs before grade resolution and a revealed defect steps `effectiveGrade` down the grade ladder, with dockage posted to cash. The remaining defect is that the entire reveal is opt-in — the agent must pass `inspect:true`, otherwise defects are priced as absent.

## What works

- `inspectionDefectReveal` (`engine/elevator.ts:627`) returns a seeded `revealed` flag and `dockageCents`; it is called at `tools/registry/logistics.ts:1033-1045` with lot id, paid bushels, raw price, moisture, wet hours, cracked pct, seed and day.
- The reveal runs before grade resolution (`logistics.ts:1029-1030` comment) and, when `revealed === true`, steps `effectiveGrade` one rung down `BIN_GRADE_LADDER` (`:1050-1060`).
- `inspectionDockage = reveal?.dockageCents ?? 0` (`:1140`) is folded into `extraDockageCents` (`:1159-1160`) and posted as a cash credit/marketing debit (`:1181-1204`).
- A `NOTICE-INSPECTION-*` entry with code `INSPECTION_DEFECT` is emitted (`:1264-1278`). [[lat.md/compliance-trade#Compliance and trade integrity#Compliance and trade integrity]]

## What is broken or missing for an AI agent

- The reveal is gated by `input['inspect'] === true` (`:1034`). A default `settle_elevator(lotId)` never inspects, so hidden defects cannot reach the ticket unless the agent knows the flag; the fallback schema does list `inspect`, but no observation hints at it. (F-03)
- Wet-hour and cracked amplifiers require `lot.wetHoldingHours` and `lot.harvestReport.crackedGrainPct`; both are now preserved by haul (`crop-haul.ts:76-91`), so the previously unreachable amplifiers are reachable — but only for lots that actually followed the haul path. (F-05)
- No `get_inspection_quote` read tool previews the reveal rate or prospective dockage before the mutating call. [[lat.md/tool-domains#Tool domains#Registry groups]]

## How to fix

1. Make inspection the default for `settle_elevator(lotId)` (with an explicit `inspect:false` opt-out) or return `INSPECTION_REQUIRED` when a lot has a defect signal and `inspect` was omitted.
2. Add a `get_inspection_quote(lotId)` read tool that runs the same seeded reveal without mutating state.
3. Add `inspectionRecommended` to `saleableLots` when moisture/wet-hours/cracked pct cross a threshold.

## Evidence

`elevator.ts:627`; `logistics.ts:1029-1060,1140-1160,1181-1204,1264-1278`; `crop-haul.ts:76-91`; `tools/input-schema-fallbacks.json`. Probe unavailable (EIO).
