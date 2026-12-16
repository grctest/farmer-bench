# Stage 4 - Slice selection

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `MAX_OBSERVED_OPPORTUNITIES = 8` (`src/farmbench/engine/observe.ts`,
  observe.ts:131).
- `selectObservedOpportunities` (observe.ts:726-746) reserves up to
  `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` slot for the first
  `PERSONA_CRITICAL_OPPORTUNITY_IDS` entry (sell-side levers, observe.ts:134-150)
  and fills the rest in relevance order, so a generic lever cannot crowd out the
  persona-critical one.
- The slice is rebuilt per observation; there is no fixed leading slice cached
  from session creation.

## What is broken or missing

- It is a *relevance* slice, not a rotation policy: if more than seven levers
  outrank a new domain's lever, it never appears. There is no aging, round-robin
  or "new domain" promotion, so rotation is not guaranteed.
- The reserved slot protects exactly one hard-coded family; other domains have no
  reservation.
- The observation does not report which levers were cut.

## Fix

- Rotate deterministically: keep the critical slot, then round-robin across active domains by last-shown phase (persisted in a bounded seam), or at minimum disclose the omitted ids and their tools.
