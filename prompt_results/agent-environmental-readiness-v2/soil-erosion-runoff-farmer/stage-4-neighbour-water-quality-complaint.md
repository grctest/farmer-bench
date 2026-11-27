# Stage 4 — Neighbour water-quality complaint

**Design intent.** `lat.md/community-welfare.md#Community standing` says complaints dock standing; the prompt asks whether the externality is surfaced as a complaint that changes standing and can be answered.

**Exposed / reachable / functional**

- `COMMUNITY_COMPLAINT_KINDS` includes `'runoff'` (`src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` :71-76). The nightly causal pass derives a runoff complaint from real state: fields with `erosionLossKgHa > 25` or `manure_runoff` violations (`community.ts#causalComplaintSignals` :439-467), applied in `applyCommunityComplaintEvents` (`:843-877`) via `recordNeighbourComplaint` (`:266`), which docks standing.
- That pass runs in the canonical night finance system: `src/farmbench/engine/finance/lifecycle-night.ts:21` → `src/farmbench/engine/finance-system.ts:112`.
- Standing is observable (`get_community`, `communityObservationBlock`, `communityAlerts` :885-915) and priced into NAV via `environmentalQualityBreakdown.standingCents` (`src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` :330-341, folded at `:438`).
- `respond_to_complaint` (`src/farmbench/tools/registry/community.ts:652`) consumes the notice, charges a priced mitigation and restores bounded standing — a real cash/standing action, not a notice.

**Broken / missing for an AI agent**

- The complaint trigger is `erosionLossKgHa > 25`, but that field stores a **cumulative annual kg/ha** estimate; the agent's `get_erosion_status` readout uses slope 0 and may not cross the same value it sees, weakening the causal link between displayed runoff and complaint.
- `communityAlerts` points at `respond_to_complaint` correctly (`:914`), but the erosion alert elsewhere points at a nonexistent tool (stage 3 finding), so remediation guidance is inconsistent across alert sources.

**Fix.** Base the runoff signal on the same settled runoff/P-K loss the agent sees and make all alert `enablingTool` strings resolve to registered tools.
