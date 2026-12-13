# Findings and fixes - Hansen neighbour

All findings **source-verified** (seed 42, current ruleset, canonical opening, 365-day horizon; no
runtime probe). Summary: **0 Critical · 0 High · 2 Medium · 4 Low**.

---

## NF-01 (Medium) - No neighbour-notification gate before a spray

- Evidence: the spray path ([[src/farmbench/tools/registry-work-orders.ts]] spray handler;
  [[src/farmbench/engine/crop-interventions.ts]] 360-430) records drift complaints after the fact;
  there is no `notify_neighbour` step or precondition, and the only notification tool is apiary
  `notifyPollinators` (sprayer-hygiene.ts:775-807).
- Impact: the documented duty "notification is required before spraying near sensitive ground" is
  not enforced or rewarded; the neighbour only learns through a complaint.
- Fix: add a persisted `sprayNotice` record per neighbour/field/day (a `notify_neighbour` action in
  `communityToolEntries`), and in the spray gate require it when `neighbourIsDriftExposed` is true
  and wind is toward that neighbour; a missing notice raises the complaint probability.
- Positive regression: a downwind spray next to Hansen without a notice raises complaint odds;
  with a notice the odds fall. Negative regression: a calm day needs no notice.

## NF-02 (Medium) - Equipment lend/borrow moves no machine capacity

- Evidence: `share_equipment` (registry/community.ts:1160-1285) pays/earns the fee and writes a
  `CommunityEquipmentLoan`, but the borrow branch adds no machine to `state.machinery.machines`,
  and `onLoanTo` on lend is read only by `return_equipment` and the loan invariant
  (invariants-community.ts:138-190) - never by [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]]
  or dispatch.
- Impact: borrowing is a pure cash cost with no capacity gain, and lending does not give up the
  machine - the reciprocal relationship and return obligation are bookkeeping only.
- Fix: on borrow, add a machine record (catalog equipment id, condition from the loan) with an
  expiry tied to the loan; on lend, exclude `onLoanTo` machines from `capacityResourcesForState` and
  dispatch until returned.
- Positive regression: a borrowed tractor adds one serviceable machine and disappears at return.
  Negative regression: a lent machine no longer counts as a farm machine slot.

## NF-03 (Low) - The neighbour is not classified as a counterparty

- Evidence: [[src/farmbench/engine/negotiation.ts#counterpartyKind]] (31-66) returns `unknown` for
  `neighbour-hansen`; [[src/farmbench/engine/reputation.ts#COUNTERPARTY]] (18-42) has no neighbour key.
  Reputation is stored under `neighbour:<id>` (reputation.ts:459-473).
- Fix: add a `neighbour` branch and a `COUNTERPARTY.neighbour` key (or document the `neighbour:<id>`
  namespace as canonical).
- Positive regression: `counterpartyKind('neighbour-hansen')` is `neighbour`/`farm`.
  Negative regression: `npc-hansen` stays `npc_farm`.

## NF-04 (Low) - Trade has no standing precondition or refusal

- Evidence: `trade_with_neighbour` applies the bounded multiplier only (registry/community.ts:171-181,
  925-1050); no standing threshold refuses.
- Fix: refuse below a published hostile floor (e.g., 10) with an enabling tool (donate/respond), or
  document the surcharge-only design.
- Positive regression: standing 5 refuses with `STANDING_TOO_LOW`. Negative regression: standing 50 trades normally.

## NF-05 (Low) - The Hansen neighbour cannot receive a donation

- Evidence: `DONATION_COUNTERPARTY_KINDS` is `['food_bank','town']` (community.ts:94-97);
  `donationPreconditions` returns `INVALID_COUNTERPARTY` for a farm (registry/community.ts:275-285).
- Fix: either allow farm neighbours with the same NAV-neutral receipt, or document that gifts to farms are unsupported.
- Positive regression: donating a sound lot to Hansen raises standing within the daily cap.
  Negative failure: an unsound lot is still refused.

## NF-06 (Low) - The water setback is advisory

- Evidence: `waterSetbackGate` (community.ts:742-774) is called only by `get_drift_risk`
  (registry/community.ts:1912); `spray_field` does not consume it. `WATER_SETBACK_MIN_DISTANCE_M = 30`.
- Fix: enforce it in the spray gate (refuse with `WATER_SETBACK_VIOLATION` and `enablingTool:
  move_spray_target`/`configure_buffer`).
- Positive regression: a 20 m field-to-water spray is refused. Negative regression: a 50 m field passes.
