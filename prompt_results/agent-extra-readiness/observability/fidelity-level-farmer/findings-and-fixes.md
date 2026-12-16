# Findings and fixes - fidelity levels

**Verdict: READY-WITH-GAPS.** The four levels are pure view transforms with live
callers and `full` is identity; delayed is narrower than its name and missing
leaves derived counts stale.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Missing level desyncs derived notice counts

- Evidence: `src/farmbench/runner/observability.ts#applyObservability` removes
  notices but spreads the original `actionableNotices`/`noticesDropped`
  (observability.ts:256-265), while `noticeCount` is recomputed. The counters
  are produced by `src/farmbench/engine/observe-views.ts` (observe-views.ts:6015-6017).
- Impact: the agent can be told there are N actionable notices while seeing fewer, or see a dropped-gap that no longer reconciles - exactly the "missing view desyncs counts" risk.
- Fix: recompute all derived counts from retained arrays in one helper and add the unit assertions in stage 8.

## Medium

### F2 - Delayed defers only a scoped subset

- Evidence: notices filtered by absolute day, postings/events emptied, alerts filtered by expiry (observability.ts:213-240); `finance`, `cashFlow`, `workOrders`, `fields`, `herds`, `deadlines` remain current.
- Impact: an agent under "delayed" still sees current cash/NAV and current work orders; the lens' stronger freshness claim is not met.
- Fix: rename/document the scope, or defer the finance/activity snapshots too.

### F3 - Alerts without expiry leak through delayed

- Evidence: `expiresAtTick === undefined` passes (observability.ts:226-230).
- Fix: also require the alert's creation tick/day to be in the past.

### F4 - Noisy scope is a fixed key list and undisclosed

- Evidence: `NOISY_NUMERIC_KEYS` (observability.ts:317-324); the note is generic (205-208).
- Fix: publish the perturbed key list.

### F5 - Cross-references not cleaned when records are removed

- Evidence: `withoutRecord` drops by id per collection (observability.ts:242-255; MISSING_RECORD_KEYS at 292-315) without dropping dependent rows.
- Fix: drop or mark dependents whose parent id disappeared.

## Low

### F6 - No per-level view/state parity test

- Evidence: only the narrow `runAdvancedSystemsExploitChecks` neutrality probe
  is referenced in `lat.md/validity.md#Exploits, metamorphic, and counterfactual`.
- Fix: add the four unit checks in stage 8.

## Verified working (not findings)

- `full` is the identity and the default
  (observability.ts:189-190, 353; `resolveRunSettings`).
- Transforms are pure copies with seeded determinism and never mutate state
  (observability.ts:185-275).
- Applied only to agent-visible reads at the dispatcher/prompt boundary
  (dispatcher-transcript.ts:63-98).
- Noisy preserves ids and counts (values only) at the record level.
- Delayed withholds current-day notices, postings and events
  (observability.ts:213-225).
