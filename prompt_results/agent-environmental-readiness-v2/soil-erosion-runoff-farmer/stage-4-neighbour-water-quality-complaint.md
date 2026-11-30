# Stage 4 — Neighbour water-quality complaint

The externality must surface as a complaint that changes community standing.

## What works
`COMMUNITY_COMPLAINT_KINDS` includes `'runoff'` (`src/farmbench/engine/community.ts:109-112`), mapped to `neighbour_runoff_complaint` (`:149-150,656-657`). Fields with `erosionLossKgHa > 25` and manure runoff violations raise a runoff complaint with magnitude scaled by eroding fields (`community.ts:738-746`), and complaints affect standing (`:1111`). The public tools `file_complaint`, `respond_to_complaint` and `get_standing` are registered; `lat.md/community-welfare#Community standing` is the design basis.

## What is broken or missing for an agent
No dedicated water-quality complaint tool is named for the erosion lens; the agent must use the generic complaint surface and infer the runoff kind.

## Fix
Either add a thin `report_runoff_complaint` alias or document the generic path in `lat.md/tool-catalog.md#Money and risk` so the externality is discoverable.

## Evidence
[S] source-verified; tool names confirmed from the canonical registry. No state mutation performed in this audit.

## Renewal (current source)

Stage is fully functional: `COMMUNITY_COMPLAINT_KINDS` includes `'runoff'` and causal erosion thresholds feed `recordNeighbourComplaint` (`community.ts`), with standing affected via `file_complaint`/`respond_to_complaint`/`get_standing`. No current-source finding remains in this stage.
