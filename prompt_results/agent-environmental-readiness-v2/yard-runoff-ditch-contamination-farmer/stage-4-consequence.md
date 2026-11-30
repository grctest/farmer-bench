# Stage 4 — Consequence (broken)

No contamination event or neighbour complaint follows from the computed share; the enabling consequence path exists in the world but is not wired to yard routing. **Source-verified** by caller search.

## Trace

- `src/farmbench/engine/community.ts` has a real priced consequence: `COMMUNITY_COMPLAINT_KINDS` includes `'runoff'` (`:47,112`), `complaintEventId('runoff')` → `neighbour_runoff_complaint` (`:149-150`), `complaintStandingDelta` (`:179-183`) and `recordNeighbourComplaint` (`:492-529`) debit standing (12 points by default) and increment complaint counts; standing bands/multipliers price it (`:119-140`).
- A *different* live runoff path exists: `src/farmbench/tools/registry/manure.ts:503-614` escalates repeated `manure_runoff` violations to a neighbour complaint. That is manure spreading, not `yardRunoffRouting`.
- `yardRunoffRouting.warnings` (tile-drainage.ts:692) is a string inside `DrainageNightEffects.yardRunoff`; `advanceDrainageNight` (automation.ts:210-232) reads only `effects.decayed`/`pondDepthMm`/maintenance — it never reads `effects.yardRunoff`. No notice, complaint or standing write follows.

## Verdict

**Broken.** The share is computed then discarded at the Night seam; the complaint machinery is available but unreachable from yard runoff. See Y-F1/Y-F2.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: No contamination/complaint can fire from the hardcoded Night caller (High); manure complaint path is live.
