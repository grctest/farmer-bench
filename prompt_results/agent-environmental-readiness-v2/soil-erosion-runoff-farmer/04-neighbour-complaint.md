# Stage 4 — Neighbour water-quality complaint

Is the externality surfaced as a complaint that changes community standing?

## What works

- `runoff` is a published complaint kind (`COMMUNITY_COMPLAINT_KINDS`, `src/farmbench/engine/community.ts:122-129`) with a catalog event id `neighbour_runoff_complaint` (`:162-163`).
- Causal signals are derived from state, not caller claims: `causalComplaintSignals` counts fields with `erosionLossKgHa > 25` plus manure-runoff violations and emits a `runoff` signal (`src/farmbench/engine/community.ts:1026-1036`).
- Nightly application records a real standing hit and increments the neighbour's complaint count via `recordNeighbourComplaint` (`:625-642`, `:1428-1463`), with a 7-day per-kind cooldown (`:1431-1438`).
- `communityAlerts` surfaces the complaint with a response tool (`:1470-1479`), and `respond_to_complaint` exists in the community tool registry.

## What is broken or missing for an AI agent

- **The trigger is a binary annual-rate test and the magnitude ignores severity.** `erosionLossKgHa > 25` compares an *annual rate* (commonly hundreds to thousands of kg/ha) to a small threshold, so nearly every managed field qualifies every week; the magnitude then scales with the *number* of eroding fields, not with how much soil is actually lost (`src/farmbench/engine/community.ts:1026-1036`). A field losing 30 kg/ha and one losing 3,000 kg/ha produce the same complaint. (Medium, F-2.)
- The complaint targets the nearest sensitive neighbour (`complaintTargetForKind`), so a farm with no sensitive neighbour nearby records no externality even while eroding.

## What is live

The complaint is real and standing-affecting, and it is reachable from erosion state without a caller-supplied flag.
