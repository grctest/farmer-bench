# Stage 2 — Taxonomy

**Verdict: Works.** All four nuisance kinds the prompt names are represented, plus drift and crop damage.

**Design intent.** `lat.md/environmental-systems.md` lists waste/nuisance sources; the prompt asks whether odour, runoff, noise and trespass are represented, not only spray drift.

**Source-verified trace (S).**
- `community.ts#COMMUNITY_COMPLAINT_KINDS` (`:109-116`) = `['drift','odour','runoff','noise','trespass','crop_damage']`.
- `complaintEventId(kind)` (`:142`) maps each kind to a catalog event id carrying its magnitude band; `complaintKindForEvent(eventId)` reverses it in `#applyCommunityComplaintEvents:1101`.
- `tools/registry/community.ts:1388-1393` validates a filed complaint kind against the same array and returns `validKinds` on rejection; `:1401-1405` passes the kind to `recordNeighbourComplaint`.

**Runtime probe (R).** `COMMUNITY_COMPLAINT_KINDS` → `['drift','odour','runoff','noise','trespass','crop_damage']`.

**What works / gaps.** Full taxonomy live and validated at the tool boundary. Gap: complaint *severity* uses one catalog magnitude table; there is no agent-visible per-kind damage estimate beyond the standing delta.

**Fix.** Publish `complaintStandingDelta(kind, magnitude)` and the catalog event band in the `file_complaint` result so the agent learns the cost of each kind (Low: `tools/registry/community.ts:1388`, `community.ts#complaintEventId`).
