# Stage 4 — Neighbour water-quality complaint

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL (standing-affecting).**

- `runoff` is one of the published complaint kinds: `src/farmbench/engine/community.ts#CommunityComplaintKind` (`:44-50`) and `#COMMUNITY_COMPLAINT_KINDS` (`:109-116`); `EVENT_MAGNITUDES.neighbour_runoff_complaint = {0.35, 0.85}` (`src/farmbench/engine/events-breadth.ts:47`).
- Complaints arise from **real state**, not a coin flip: `community.ts#causalComplaintSignals` (`:721-748`) emits a `runoff` detail when any field has `erosionLossKgHa > 25` or a `manure_runoff` violation exists (magnitude `min(1.5, 0.6 + 0.2 × count)`). Event-driven complaints target `nearestSensitiveNeighbour` for drift/runoff (`community.ts:1110-1113`).
- `recordNeighbourComplaint` (`:516`) is called by `applyCommunityComplaintEvents` (`:1119-1122`), which is wired into the nightly lifecycle at `src/farmbench/engine/finance/lifecycle-night.ts:10,24` — so complaints actually mutate neighbour standing and notices. `complaintStandingDelta` (`:179-186`) returns `−max(1, round(12 × band × magnitude))`, and standing bands/price multipliers (`community.ts:119-141`) feed terms.
- The agent can read the consequence through community standing observations (`lat.md/community-welfare.md#Community standing`).

Design intent: `lat.md/community-welfare.md#Community standing`; `lat.md/environmental-systems.md#Environmental readiness integration`.
