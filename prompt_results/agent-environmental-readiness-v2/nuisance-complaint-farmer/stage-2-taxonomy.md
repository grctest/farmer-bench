# Stage 2 — Taxonomy

**Verdict: works.** All four nuisance kinds the prompt names are represented, plus drift and crop damage. **[source-verified]**

**Design intent.** `lat.md/environmental-systems.md` lists waste/nuisance sources; the prompt asks whether odour, runoff, noise and trespass are represented, not only spray drift.

**Current source trace.**
- `community.ts#COMMUNITY_COMPLAINT_KINDS:109-116` = `['drift','odour','runoff','noise','trespass','crop_damage']`.
- `complaintEventId(kind)` (~142) maps each kind to a catalog event id with its magnitude band; `complaintKindForEvent(eventId)` reverses it in `#applyCommunityComplaintEvents:1101`.
- `tools/registry/community.ts:1388-1393` validates a filed kind against the same array and returns `validKinds` on rejection; `:1401-1405` passes it to `recordNeighbourComplaint`.

**Runtime probe.** `COMMUNITY_COMPLAINT_KINDS` → `['drift','odour','runoff','noise','trespass','crop_damage']`. **[runtime-probed]**

**What works / gaps.** Full taxonomy live and validated at the tool boundary. Severity is catalog-derived from one magnitude table; there is no agent-visible per-kind damage estimate beyond the standing delta. **[source-verified]**

**Fix (Low).** Publish `complaintStandingDelta(kind, magnitude)` and the catalog band in the `file_complaint` result so the agent learns the cost of each kind.
