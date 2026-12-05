# Stage 2 — Complaint (`recordNeighbourComplaint`)

**Verdict: implemented; one debit per filing call site, unique notice ids at
spray/Night sites. The public farm-to-neighbour filer has no idempotency (Low, in NSC-06 family).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `file_complaint` (farm→neighbour), `respond_to_complaint`, `get_community`/`get_reputation` reads | `tools/registry/community.ts:1565-1621,1708-1873,401-490` |
| Reachable | Spray completion (seeded roll), Night causal signals, catalogue complaint events | `crop-interventions.ts:390-412`, `community.ts:1361-1459` |
| Executed | `recordDriftComplaint` → `recordNeighbourComplaint`: standing debit via `complaintStandingDelta`, `complaints+1` | `community.ts:818-887,616-633,190-197` |
| Effective | Standing clamped 0..100, bands ally≥85/friendly≥65/neutral≥35/strained≥15 (`community.ts:130-137`); mirrored to reputation `neighbour:<id>` at tool sites | `tools/registry/community.ts:157-169` (`mirrorNeighbourStanding`) |
| Observable | Notice `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` / `NOTICE-COMPLAINT-…` with `neighbourId`; `communityAlerts` → enabling `respond_to_complaint` | `crop-interventions.ts:390,404-412`, `community.ts:1462-1493` |
| Settled/durable | Persisted on `NeighbourState.standing/complaints`; invariant `assertCommunity` bounds both | `engine/state/invariants-community.ts:13-62` |
| Repeatable | Spray path dedupes by notice id (`:391`); Night event path dedupes `NOTICE-COMPLAINT-<event.id>` (`community.ts:1386-1389`); causal path 7-day recency guard (`:1422-1430`) | as listed |

## Complete trace

Spray: work-order completion → `applySprayDriftComplaints`
(`crop-interventions.ts:392-402`) → `recordDriftComplaint(state, neighbour,
weather, cropId, clock, sprayComplaintMagnitude(factor*(1+risk)))`
(`community.ts:818`) → `recordDriftComplaintAtMagnitude` (`:852`) clamps
magnitude 0.5–1.5 (`:868`, `clampComplaintMagnitude:176`) →
`complaintStandingDelta('drift', magnitude)` = `-max(1, round(12*band*magnitude))`,
drift band midpoint (0.25+0.75)/2 = 0.5 (`events-breadth.ts:45,56-67`) →
`recordNeighbourComplaint` (`:870`) → persisted `DriftComplaintChain`
{neighbourId, risk, magnitude, standingDelta, standing, termsMultiplier}
(`:796-804,876-886`). Notice written by caller, not the engine helper — replay
safe because the call site checks the notice id first (`crop-interventions.ts:391`).

Night: finance composer `communityComplaintsNight`
(`engine/finance/lifecycle-night.ts:20-32`) → `applyCommunityComplaintEvents`
(`community.ts:1361`): active catalogue complaint events (one per event id),
causal signals from real state (spills/manure violations→odour, erosion/
runoff violations→runoff, night work→noise, open animal_escape→trespass,
spray violations→drift; `:1001-1056`), wildlife crop-damage (≤1/night) and
security alarms (≤1 open + ≤1 investigated/night).

`file_complaint` (public): caller `kind` validated against
`COMMUNITY_COMPLAINT_KINDS`, magnitude clamped, then
`recordNeighbourComplaint` + `recordCommunityReputation`
(`registry/community.ts:1599-1609`). **No notice, no cost, no once-key** — the
agent can repeat it to drive a neighbour to 0 standing for free. Self-harming
(it lowers the bucket that prices NAV/sales) so ranked Low inside NSC-06's
per-call farming fix family, not a mint.

## Economics (source-derived arithmetic)

Default drift debit at magnitude 1: `round(12*0.5*1)=6` points. NAV standing
bucket: `(pricedStanding-50)*400c` per neighbour (`scoring.ts:258-260,441-446`)
→ −2,400c NAV per default complaint. Maximum drift debit at magnitude 1.5:
`round(12*0.5*1.5)=9` points.
