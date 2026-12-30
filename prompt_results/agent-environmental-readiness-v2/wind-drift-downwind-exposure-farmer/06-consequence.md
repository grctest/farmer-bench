# 06 — Consequence

Do complaints actually mutate community standing and feed back into future operations?

## The chain

1. **Filing.** `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:344`) runs from the completed-spray settlement (`src/farmbench/engine/crop-operations.ts:1296`) and from the spray-ticket stop path (`src/farmbench/engine/spray-ticket-terms.ts:322`). It builds `sprayPassGeometry` from the settlement day's field weather and label buffer, projects each drift-exposed neighbour, computes `factor = sprayDriftExposureFromGeometry(...)`, skips below `SPRAY_DRIFT_EXPOSURE_FLOOR = 0.02`, then rolls a seeded probability `factor * 1.5 * driftCover * driftMultiplier * (1 + risk)`.
2. **Mutation.** A hit calls `recordDriftComplaint` → `recordDriftComplaintAtMagnitude` (`src/farmbench/engine/community.ts:1073`, `:1107`) → `recordNeighbourComplaint` (`:791`). Standing moves by `complaintStandingDelta('drift', magnitude)` = `-max(1, round(12 * 0.5 * clamp(magnitude)))`, and the neighbour's `complaints` count increments. A `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` notice is emitted with a stable id, so a replay cannot double-file.
3. **Feedback into operations.**
   - **NAV**: `environmentalQualityBreakdown.standingCents = (standing − 50) * 400` (`src/farmbench/engine/scoring.ts:659-678`, `STANDING_CENTS_PER_POINT = 400`).
   - **Pricing/terms**: `communityStandingMultiplier` (`0.95 + standing/1000`) and `communityTermsMultiplier` (`1 − (standing − 50)/1000`) are read by `work-order-planning.ts:562`, the neighbour sale and coop routes in `src/farmbench/tools/registry/community.ts`, and `marketing-contracts.ts:1476`.
   - **Response tool**: `respond_to_complaint` pays cash and restores up to 12 standing.

## What works (`runtime-probed`, seed `wind-drift`, day 17)

Driving `applySprayDriftComplaints` on a completed corn spray at `windMs 10.5`, `dir 108`:

- `neighbour-orchard` (east, 1.2 km) went from `complaints: 0 / standing: 50` to `complaints: 1 / standing: 44` (−6).
- A `SPRAY_DRIFT_COMPLAINT` notice `"Orchard Ridge reported spray drift from F-001"` was queued.
- `environmentalQualityBreakdown` before → after: `standingCents 0 → -2400`, `totalCents -2,900,182 → -2,902,582` (a `$24` NAV write-down).
- Filing is idempotent: existing tests pin that a replay appends no duplicate record (`tests/unit/engine/complaint-record-authority.test.ts` — 11/11 pass) and that the notice id is stable.
- `complain` → `respond_to_complaint` restores standing; the complaint records bound to ≤ 20 per neighbour and survive canonical reload (pinned by the same tests).

## What is broken or missing

1. **The consequence is economically tiny.** One complaint costs `~$24` NAV (`6 pts × $4`) and ~1.2 % on local terms. On the shipped opening NAV (`-$29,001` on this seed) that is ~0.08 %, and standing can be restored for a cash payment via `respond_to_complaint`. Even a season of drift complaints barely moves the profit outcome. **High (calibration).**
2. **Only one neighbour can be hit per completed pass, and the test-day roll is a single seeded draw.** With `factor` mostly below ~0.1 after the buffer, complaints are rare and easy to avoid; drift is a nuisance rather than a risk that shapes decisions. **Medium.**
3. **Complaints surface late.** There is no warning/notice before the seeded roll has already docked standing; the agent sees only the after-the-fact `SPRAY_DRIFT_COMPLAINT` notice. The pre-spray mitigation lever that exists (`get_drift_risk({ bufferM })`) is unreachable through the dispatcher (see §04). **Medium.**
4. **The damage lives in a nullable-extended state block**, so a run that never receives a complaint stays byte-identical; that is good for determinism, but it also means there is no year-over-year storytelling (no neighbour escalates from `neutral` to `strained`/`hostile` in normal play). **Low (design note).**

## Fixes

- Scale the standing debit and the terms multiplier so a complaint is material: e.g. raise `STANDING_CENTS_PER_POINT` or apply a multiplier to `communityTermsMultiplier` proportional to the measured exposure, and/or add a multi-complaint escalation (second complaint at the same neighbour doubles the debit, as `communityStandingBand` already has hostile tiers).
- Emit a pre-spray advisory notice when `driftComplaintRisk` is in the top band, pointing at `get_drift_risk(bufferM=...)` so the agent has an explicit mitigation lever.
- Surface the complaint chain in `get_observation` (already present) and in the `get_drift_risk` response (`complaints` count is already in `neighbours`) so the feedback is legible.

