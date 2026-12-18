# Stage 4 - Stale alert timing

**Verdict: WORKS.** The alert fires before expiry, on the expiry day and after
it, not only after expiry. The remaining defects are alert retention and
ranking, not timing math.

**Evidence:** source-verified; committed-artifact (`imagery.test.ts` read as text).
**Design reference:** `lat.md/crops.md#Precision imagery and decision support`
(crops.md:185: "Alerts fire ... 2 days before expiry") and
`lat.md/information-programs.md#Information dating` for the inclusive predicate.

## What works

`src/farmbench/engine/imagery.ts#imageryAlerts` (imagery.ts:364-381):

- `now = infoDate(clock.yearIndex, clock.day)` and
  `days = imageryDaysToExpiry(order, now)` = `expiry - now` in absolute days.
- The filter is `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` (2),
  i.e. every order at `days <= 2`. So it fires **two days before** expiry, on
  the expiry day and afterwards. The prompt's suspicion that it fires only after
  expiry does not reproduce.
- The message distinguishes `expires in N day(s)` from `is stale`
  (imagery.ts:372-375) and severity is `low` while expiring, `medium` once
  expired (imagery.ts:376-377).
- The alert id is per order (`imagery:${order.id}`) and the alert carries
  `enablingTool: 'order_imagery'` (imagery.ts:370, 378).
- It is recomputed from state every round; it reaches `buildObservation` through
  `src/farmbench/engine/observe-views.ts` (observe-views.ts:5055) and the
  `get_imagery_status` tool, and a committed test asserts both the pre-expiry
  window and the post-expiry state (`tests/unit/engine/imagery.test.ts:146-169`
  and `:189-205`).

## What is broken or missing

### Expired alerts never clear and never acknowledge (Medium, F5)

Orders are never pruned (see F3), and `imageryAlerts` maps every retained order
on every round. An expired order therefore emits the same `medium` alert for the
rest of the run, up to `MAX_IMAGERY_ORDERS = 12` of them (imagery.ts:52;
invariants-extra.ts:2025-2030). There is no dismiss/ack field and no ageing-out.
The observation merges them into the alert fan-in, and the text prompt caps
alerts at 25 after ranking by severity (`src/farmbench/providers/prompt.ts`,
prompt.ts:222, 271-289, 712-745). A `medium` alert with no `deadlineDay` is in
the weakest retention class: it can be dropped entirely once enough
higher-severity alerts exist, and it is never resolved.

### The expiry-day message reads as expired (Low, F11)

At `days === 0` the message is `expires in 0 day(s)` while `imageryFresh` is
still true (inclusive predicate, info-state.ts:341-344). An agent can read that
as already stale.

### No confidence-based alert (Low, F15)

A reading with poor confidence (high `cloudRisk`/noise, low sensor multiplier)
is not flagged unless it is also near expiry. The stored `confidence` is only
visible through `get_imagery_status`.

## Fix

- Deduplicate alerts per field (keep the newest order) and suppress an expired
  order after a bounded number of days, or prune expired orders at Night.
- Add a `dismissed`/ack stamp or simply stop alerting once the field has a newer
  order.
- Word day 0 as `expires today (still usable)`.
- Optionally add a low-confidence advisory using the stored `confidence`.
