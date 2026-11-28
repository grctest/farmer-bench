# Stage 3 — Recording

**Verdict: works.** Events and causal night signals create real complaints with notices and bounded history. **[source-verified]**

**Design intent.** `lat.md/community-welfare.md` expects the world to answer back; `lat.md/environmental-systems.md` expects nuisance sources to be causal.

**Current source trace.**
- `community.ts#recordNeighbourComplaint` (516+) defaults to −12 standing or uses `complaintStandingDelta(kind, magnitude)`; calls `adjustNeighbourStanding` and increments the complaint count.
- `#applyCommunityComplaintEvents` (1081-1179) walks active catalog events (deduped by `NOTICE-COMPLAINT-<event.id>`), targets `nearestSensitiveNeighbour` for drift/runoff and the first neighbour otherwise, and at `phase === 'night'` processes `causalComplaintSignals(state)` into `COMPLAINT_<KIND>` notices — all six kinds covered.
- Live caller: `engine/finance/lifecycle-night.ts:24` calls `applyCommunityComplaintEvents` in the Night pass. Other producers: `crop-interventions.ts:327`, `livestock-husbandry.ts:1538`, `bees.ts:1634`, and `applyWildlifeNightComplaints`/`applySecurityNightComplaints` (~979+, ~1015+). **[source-verified]**

**Runtime probe.** Not run (stateful Night pass); call chain source-verified.

**What works / gaps.** Complaints are real, deduplicated and nightly. Gap: the causal-signal dedup window is a fixed 7 days by notice code (`community.ts:1141-1147`), so repeated nuisances within a week collapse into one standing hit. **[source-verified]**

**Fix (Low).** Derive the dedup window from the catalog event band per kind instead of a fixed 7 days.
