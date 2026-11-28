# Stage 4 — Neighbour water-quality complaint

The externality must surface as a complaint that changes community standing.

**Design intent:** `lat.md/community-welfare.md#Community standing` defines neighbour standing and complaints; `lat.md/environmental-systems.md#Environmental readiness integration` requires externalities to settle; `lat.md/tool-domains.md` requires enabling tools.

**What works (source-verified):** `COMMUNITY_COMPLAINT_KINDS` (`community.ts:109`) includes the runoff complaint kind; `recordNeighbourComplaint` (`:516`) mutates standing and is invoked from real settlement paths (`community.ts:860,1005,1119`, `crop-interventions.ts:327`, `bees.ts:1634`). The community tool validates kinds and records complaints (`tools/registry/community.ts:1388-1404`), and `EVENT_MAGNITUDES.neighbour_runoff_complaint` (`events-breadth.ts:47`) supplies severity. Standing is priced into NAV via `environmentalQualityBreakdown` (`scoring.ts`, per `lat.md/environmental-systems.md#Environmental readiness integration`).

**No new finding:** the complaint is causal and standing-affecting.

**Verdict:** externality is real and socially consequential.
