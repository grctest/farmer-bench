# Stage 3 — Recording

**Verdict: Works.** Events and causal night signals create real complaints with notices and bounded history.

**Design intent.** `lat.md/community-welfare.md` expects the world to answer back; `lat.md/environmental-systems.md` expects nuisance sources to be causal.

**Source-verified trace (S).**
- `community.ts#recordNeighbourComplaint` (`:516-533`) defaults to −12 standing or uses `complaintStandingDelta(kind, magnitude)`; calls `adjustNeighbourStanding` and increments `neighbour.complaints`.
- `#applyCommunityComplaintEvents` (`:1081-1174`) walks active catalog events (deduped by `NOTICE-COMPLAINT-<event.id>`), targets `nearestSensitiveNeighbour` for drift/runoff and the first neighbour otherwise, and at `phase === 'night'` processes `causalComplaintSignals(state)` into `COMPLAINT_<KIND>` notices — all six kinds covered (`lat.md`-style comment at `:1076-1079`).
- Live caller: `engine/finance/lifecycle-night.ts:10,24` calls `applyCommunityComplaintEvents` in the Night pass, so it runs every night. Other producers: `crop-interventions.ts:327`, `livestock-husbandry.ts:1538`, `bees.ts:1634` (spray/bees), `wildlife.ts` via nuisance signals.

**Runtime probe (R).** Not run (stateful Night pass, no `bun`); call chain source-verified.

**What works / gaps.** Complaints are real, deduplicated and nightly. Gap: the causal-signal dedup window is 7 days by notice code (`community.ts:1141-1147`), so repeated nuisances inside a week collapse into one standing hit — arguably lenient.

**Fix.** Make the dedup window per-kind configurable from the catalog band rather than a fixed 7 days (Low: `community.ts#applyCommunityComplaintEvents:1141`).
