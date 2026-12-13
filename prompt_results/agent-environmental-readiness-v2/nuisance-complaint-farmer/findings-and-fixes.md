# Findings and fixes - nuisance complaints (fresh audit)

Source-first audit of current `src/`. Every finding is **source-verified**; runtime behavior was
**not re-probed** in this batch.

Severity counts: **Critical 0, High 0, Medium 1, Low 5.**

---

## NC-01 - Catalog-event complaints mostly target the first neighbour, not the exposed one

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` (target is
  `nearestSensitiveNeighbour` only for drift/runoff, else `(next.neighbours ?? [])[0]`);
  `#complaintTargetForKind` exists but is used only for causal signals.
- Why: a noise complaint should hit the town and a trespass complaint the closest neighbour; instead odour, noise, trespass and crop damage all dock whichever neighbour is first in the array. The standing loss lands on an unrelated party and the spatial story is wrong.
- Exact fix: route every complaint through `complaintTargetForKind`, and distance-weight the magnitude.
- Positive regression: a noise event docks the town, not a distant farm.
- Negative regression: a single-neighbour farm behaves exactly as today.

## NC-02 - Repeat nuisances collapse under a fixed 7-day dedup

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/community.ts#applyCommunityComplaintEvents`
  (`notice.day > clock.day - 7` check per kind).
- Why: one causal complaint of a kind suppresses every further complaint of that kind for seven days regardless of new evidence or magnitude, so a persistent spill or erosion problem is undercounted and the standing book understates it.
- Exact fix: use a per-source cooldown or a weekly cap per neighbour, and keep magnitude in the notice.
- Positive regression: a worsening nuisance produces additional complaints inside the week.
- Negative regression: an unchanged nuisance still produces at most one complaint per source per week.

## NC-03 - The spray standing multiplier is advisory, and standing economics are neighbour-gated

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/tools/work-order-planning.ts#sprayBillPricing`
  (`settlementInput: false`); `src/farmbench/engine/community.ts#averageCommunityStanding`
  (returns 50 with no neighbours); `#communityStandingMultiplier` (0.95-1.05).
- Why: neighbour standing reprices neighbour trades and NAV but never a spray, the multiplier is narrow, and with no neighbours the whole lever is neutral.
- Exact fix: make the spray multiplier a settlement input (or remove the advisory row), widen the range, and document the no-neighbour neutral.
- Positive regression: a hostile neighbour measurably raises spray cost.
- Negative regression: a farm with no neighbours is unchanged.

## NC-04 - Only an aggregate complaint count is persisted per neighbour

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/state/community-state.ts#NeighbourState` (`complaints`,
  `lastInteractionYearIndex/Day` only).
- Why: an agent cannot see the kind, magnitude or date of past complaints, and once notices age out there is no history at all.
- Exact fix: persist a bounded history array per neighbour and surface it in `get_community`.
- Positive regression: the observation shows the last N complaints with kind and day.
- Negative regression: the existing count stays accurate.

## NC-05 - Documented default standing dock is not what a detailed complaint applies

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/community.ts#recordNeighbourComplaint` (`-12` only when
  `detail` is undefined; else `complaintStandingDelta`).
- Why: `lat.md/community-welfare.md` says complaints dock 12 points by default, but every complaint with a kind applies `-max(1, round(12*band*scale))` - typically 6-9 - so the documented default and the live path disagree.
- Exact fix: document the magnitude-scaled delta (or make the default detail produce 12).
- Positive regression: docs and code agree.
- Negative regression: the bounded clamp is unchanged.

## NC-06 - Complaint mitigation price ignores the actual complaint magnitude

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry/community.ts` (`respond_to_complaint`: `debit =
  |complaintStandingDelta(kind)|`, `cost = max(100, debit*100)`).
- Why: the cost and restored standing are derived from the kind's default delta, not from what the notice actually charged, so a severe complaint is as cheap to answer as a mild one (and can restore up to 12 points).
- Exact fix: store the applied delta/magnitude on the notice and price the response from it.
- Positive regression: a severe complaint costs more to mitigate.
- Negative regression: a default complaint costs what it costs today.
