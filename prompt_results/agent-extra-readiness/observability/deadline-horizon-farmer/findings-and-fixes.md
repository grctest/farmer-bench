# Findings and fixes - deadline horizons

**Verdict: READY-WITH-GAPS.** Both horizons reach the agent, but some named
deadlines have no action and overdue named rows silently age out.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Named deadlines with no enabling tool

- Evidence: `src/farmbench/engine/observe-alerts.ts#namedDeadlines` pushes
  `insurance:rma:premium_due` (708-714), per-policy `sales_closing`/`acreage_report`/`premium_due`
  (723-745) and `certification:*:expiry` (751-758) with no tool argument; published
  by `src/farmbench/engine/observe-views.ts#buildObservation` deadline merge (5093-5129).
- Impact: the agent sees a date it cannot act on.
- Fix: attach the real premium/certification tools (or an explicit
  `noActionAvailable` reason) and validate them like every other hint
  (observe-alerts.ts:588-606).

## Medium

### F2 - Overdue named deadlines vanish after seven days

- Evidence: named rows filtered `daysUntil >= -7` (observe-views.ts:5096-5097),
  while near-term rows have no lower bound (5107).
- Impact: an unpaid lease notice or delivery deadline disappears from the slice while still actionable.
- Fix: keep overdue rows with an `overdue` flag and a cap.

### F3 - `upcomingObligationItems` drops overdue items

- Evidence: items outside `[start, start+horizon]` are filtered
  (obligations-night.ts:81-83), despite the item type carrying `overdue`.
- Fix: include overdue items or return them separately.

### F4 - Global and per-policy RMA rows can duplicate

- Evidence: the global cutoff pushes at observe-alerts.ts:692-722 and each
  policy pushes its own days at 723-745.
- Fix: dedupe by obligation.

### F5 - Deadline slice is unbounded

- Evidence: every near-term obligation/scheduled item plus every named row in window is included (observe-views.ts:5099-5127); no cap.
- Fix: publish a bound and a dropped count.

## Low

### F6 - No deadline-horizon probe

- Evidence: no committed test asserts lead time or tool presence (stage 8).
- Fix: add the scripted probe.

## Verified working (not findings)

- The 60-day named horizon is merged with the short payable window, not replaced (observe-views.ts:5093-5129).
- The merged slice is nearest-first and deterministic (5127-5129).
- Tool-bearing deadlines resolve to registered tools (observe-alerts.ts:588-606).
- Obligation rows are state-derived and clear when settled
  (obligations-night.ts:63-138).
