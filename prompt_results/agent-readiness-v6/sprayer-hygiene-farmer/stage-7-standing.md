# Stage 7 — Standing

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `community.ts#get_reputation`; Night inspection system | one entry | source-verified |
| Reachable | `weather.ts#driftDepositionFactor` current owner | state-derived | source-verified |
| Executed | `crop-interventions.ts#applySprayDriftComplaints`; `community.ts#recordNeighbourComplaint/#adjustNeighbourStanding`; `finance/compliance-night.ts#inspectionLotteryNight` | live | source-verified |
| Effective | complaints/violations -> fines/standing once | source-verified |
| Observable | standing + notices | source-verified |
| Settled | fine ledger once | source-verified |
| Repeatable | mitigation changes future drift/standing | source-verified |

## Complete trace

Drift deposition, neighbour complaints, standing adjustments and the Night inspection lottery are wired; rejection is non-destructive and complaints are not duplicated. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`. Historical stage analysis above is retained; no runtime probe was run.
