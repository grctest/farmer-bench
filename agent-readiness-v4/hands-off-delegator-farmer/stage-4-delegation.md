# Stage 4 — Delegation (hands-off delegation, v4)

Delegation remains wired end-to-end: proposed→queued, spend authority and foreman allowlist all work.

**Works.** `delegateWorkOrder` (`src/farmbench/engine/delegation.ts`) emits `WORK_ORDER_DELEGATED`, moves a `proposed` order to `queued`, and returns `APPROVAL_REQUIRED` below a spend limit then OK after the limit is raised; `withinSpendLimit` and `APPROVAL_REQUIRED` paths in `src/farmbench/engine/workforce.ts` remain live. Chore delegation enforces the foreman allowlist (`delegation.ts:278-301`; `src/farmbench/tools/registry/labor.ts:682,747-766`). These are the v2/v3 FIXED items preserved.

**No new defect.** Source-verified, runtime not re-probed for the spend-limit A/B.
