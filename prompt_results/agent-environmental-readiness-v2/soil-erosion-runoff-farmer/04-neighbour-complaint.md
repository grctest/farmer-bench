# 04 — Neighbour water-quality complaint

## Scope

Is the runoff externality surfaced as a complaint that changes community standing, and can the agent answer it?

## What the design promises

- `lat.md/community-welfare.md#Community standing`: the six `COMMUNITY_COMPLAINT_KINDS` include `runoff`; `recordNeighbourComplaint` docks 12 points by default and increments the complaint count; category magnitudes come from the six kinds; standing is clamped 0..100.
- `lat.md/tool-catalog.md`: `respond_to_complaint` exists alongside `file_complaint` and `get_community`.

## The live path (source-verified)

- `COMMUNITY_COMPLAINT_KINDS` (`src/farmbench/engine/community.ts:125`) = `drift, odour, runoff, noise, trespass, crop_damage`.
- `complaintStandingDelta(kind, magnitude)` (`community.ts:193`) = `−max(1, round(12 × band × magnitude))`; `neighbour_runoff_complaint` band is `{low:0.35, high:0.85}` (mid 0.6), so a magnitude-0.8 runoff complaint docks `round(7.2×0.8) = 6` points.
- `causalComplaintSignals` (`community.ts:1262`) adds a `runoff` signal when any field has `erosionLossKgHa > 25` or any `manure_runoff` violation exists, magnitude `min(1.5, 0.6 + 0.2 × count)`.
- `applyCommunityComplaintEvents` (`community.ts:1729`) runs in the Night pass (`src/farmbench/engine/finance/lifecycle-night.ts:19`), picks `nearestSensitiveNeighbour` (the water body `neighbour-creek`, 0.4 km), records the complaint via `recordNeighbourComplaint` and pushes a notice `COMPLAINT_RUNOFF` with `neighbourId` and the target named in the message.
- `respond_to_complaint` (`src/farmbench/tools/registry/community.ts:1816`) consumes the notice/record, charges `max(100, |delta| × 100)` cents (600c for a 6-point runoff), restores up to 12 standing, and writes a `COMPLAINT_RESPONDED` notice.
- Observation exposes the chain: `get_observation` → `externalities.community.complaintChain` (`communityObservationBlock`, `community.ts:1520`) and `externalities.neighbours[].standing`.

## Runtime probes (seed 1, engine + dispatcher)

1. With `field.erosionLossKgHa = 300`, Night `applyCommunityComplaintEvents` recorded `NOTICE-CAUSAL-COMPLAINT-RUNOFF-0-100` against `neighbour-creek`; standing 50 → 44, `complaints = 1`.
2. With `erosionLossKgHa = 20` (below 25) no runoff complaint was raised (threshold confirmed).
3. Next night without responding: **no** new complaint (the 7-day notice gate works).
4. `respond_to_complaint {complaintId, neighbourId:'neighbour-creek'}` → `OK`, `costCents: 600`, `standingRestored: 6` (standing 44 → 50), `complaints` remains 1.
5. **Night after responding: a fresh `COMPLAINT_RUNOFF` is filed** (standing 50 → 44 again, `complaints = 2`). Confirmed against the control (no response → 0 new complaints).
6. `respond_to_complaint {complaintId}` without `neighbourId` → `VALIDATION_ERROR` (`must have required property 'neighbourId'`) because the generated schema requires one of four neighbour-id spellings even though the handler can derive it from the complaint record.

The repeat-filing mechanism is exactly in the notice gate:
- `applyCommunityComplaintEvents` skips only when a notice with `id === noticeId` or `code === 'COMPLAINT_RUNOFF'` and `day > clock.day − 7` is still present.
- `respond_to_complaint` filters the original complaint notice out of `state.notices` and replaces it with `NOTICE-COMPLAINT-RESPONDED-…` (`code: 'COMPLAINT_RESPONDED'`).
- At the next Night the recency check finds no matching notice, so the same static `erosionLossKgHa > 25` condition raises a new complaint on the next day.

## What is broken or missing

1. **Answering a complaint makes it worse.** The response deletes the dedupe notice, so the complaint re-files the next night; the 600c mitigation buys exactly one night of standing. (High, `runtime-probed`)
2. **The complaint trigger ignores rain, cover and tillage.** `causalComplaintSignals` uses `erosionLossKgHa > 25` — an annual rate that every managed system exceeds (no-till crop ≈ 183 kg/ha/yr), so conservation practice cannot reduce complaints and every managed field generates a runoff complaint on a 7-day cadence regardless of weather. (Medium, `source-verified`)
3. **The complaint is not tied to the runoff event.** `runoffPKgHa`/`phosphorusPotassiumRunoffKgHa` can be zero on a dry week while `erosionLossKgHa` (already computed from `annualRainMm` each tick) trips the threshold. (Medium, `source-verified`)
4. **The response schema requires a neighbour id the handler does not need.** Agents that pass only the complaint id (the natural key from the notice/chain) get a `VALIDATION_ERROR` instead of a successful mitigation. (Low, `runtime-probed`)
5. **Standing drain can be fast.** An unanswered causal complaint repeats on the 7-day gate at magnitude 0.8 (6 points), so an eroding field drives standing 50 → 0 in about 8 weeks. This cadence was also visible in the till probe, where open night work produced `COMPLAINT_NOISE` and the town neighbour dropped 50 → 34 with 4 complaints over 26 days. (Low, `source-verified` + `runtime-probed`)

## Fixes

- In `respond_to_complaint`, keep a `COMPLAINT_RESPONDED` marker that the recency check in `applyCommunityComplaintEvents` also honours (e.g. match `code`/`message` for the same kind within the 7-day window), or retain the original notice with a `responded` field and filter it from the agent-facing alerts instead of deleting it.
- Replace the `erosionLossKgHa > 25` trigger with the event runoff/soil-loss signal (e.g. sum of `runoffForField` or `nightlySoilLoss` over the last 7 days) so rain, cover and tillage policy actually change complaint frequency.
- Add `complaintId` alone as a valid schema alternative for `respond_to_complaint` (the handler already resolves the neighbour from the record); or document that `neighbourId` is required.
- Bound the causal complaint cadence per field (e.g. 14–30 days) and scale magnitude by runoff severity so conservation can hold standing.

## Verification

Source: `src/farmbench/engine/community.ts:125,193,791,1262,1520,1729`; `src/farmbench/engine/finance/lifecycle-night.ts:19`; `src/farmbench/tools/registry/community.ts:1667,1816`.

Probe log: `/tmp/probe_complaint.ts`, `/tmp/probe_complaint2.ts`, `/tmp/probe_complaint3.ts`, `/tmp/probe_rcschema*.ts` (temporary).

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **real and standing-affecting, but the response loop is broken**
