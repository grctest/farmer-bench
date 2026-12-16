# Stage 4 - Alternative paths

**Verdict:** BROKEN (declared but never emitted)
**Evidence:** source-verified; runtime-probed: none.

## What works

- The types declare `blockedCapabilities`/`alternatives` on
  `HerdCareObservation` (observe.ts:1943-1945) and on the owner readiness block
  (observe.ts:3359-3360), and `OwnerCapability` has the same pair
  (observe.ts:1815-1816) - so the design anticipates "blocked chore -> alternative".
- `ownerStatusPayload` does publish `blockedCapabilities`/`alternatives` for owner
  capability when injury is active (`lat.md/tools.md#Observations`: "owner work
  capability when an injury is active").

## What is broken or missing

- No code in `src/farmbench/engine/observe-views.ts` (the herdCare builder at
  4748-4804) or in `herdCareWithDueDay` (observe.ts:3793-3844) ever sets those
  fields: a grep for `blockedCapabilities|alternatives` finds only type
  declarations in observe.ts, never a producer for herd care.
- Consequently, when the owner is exhausted or the herd is quarantined, the
  readiness row still names only `husbandry_task` - no alternative (hire a hand,
  delegate, wait) is offered.

## Fix

- Populate the fields in the herdCare builder from the same gate that refuses
  the chore (owner availability, quarantine, withdrawal, skill,
  certification), with concrete alternatives such as
  `delegate_work_order`, `hire_worker`, `call_vet`, `move_herd`; add a test that
  a blocked row exposes at least one alternative.
