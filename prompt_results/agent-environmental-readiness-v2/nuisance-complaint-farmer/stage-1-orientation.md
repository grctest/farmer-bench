# Stage 1 — Orientation

**Verdict: works.** Standing, complaint history, bands, terms multiplier and sensitive neighbours are all observable with enabling tools. **[source-verified]**

**Design intent.** `lat.md/community-welfare.md#Community standing` expects standing and neighbour relations to be legible; `lat.md/tool-catalog.md` expects enabling schemas.

**Current source trace.**
- `observe.ts` publishes `communityTermsMultiplier` via `communityStandingNavHint(state)` (2634-2637) and types a `community` block (2032-2063) and a `neighbours` array (2053-2063).
- `observe-views.ts:1387` composes `community: communityObservationBlock(state)`; `community.ts#communityObservationBlock` (950-977) returns `averageStanding`, `band`, `complaintChain`, `neighbourCount`, `donationCount` and intake state. `#complaintChain` (~905-947) emits per-notice `kind`, `source`, `neighbourId`, `day`, `standingDelta`.
- `observe-views.ts:1394-1404` maps `state.neighbours` into the view with `id`, `kind`, `name`, `distanceKm`, `bearing`, `sensitiveCrop`, `standing`, `lastInteractionDay`, `donations`.
- `observe-views.ts` merges `wildlifeAlerts(state)` (~2921); `community.ts#communityAlerts` (~1182-1213) emits notices with `enablingTool:'respond_to_complaint'`. `file_complaint`, `respond_to_complaint`, `trade_with_neighbour`, `get_reputation` have fallback schema keys. **[committed-artifact]**

**Runtime probe.** Not run for stateful observation; pure multipliers probed in stage 4. **[source-verified]**

**What works / gaps.** Standing, per-neighbour standing and complaint history are visible. No orientation blocker remains.

**Resolved since prior run.** The prior "no per-neighbour history in observation" finding no longer reproduces: `observe-views.ts:1394-1404` publishes neighbours with standing, and `community.complaintChain` carries `neighbourId`/`kind`/`standingDelta`. **[source-verified]**

**Fix.** None required.
