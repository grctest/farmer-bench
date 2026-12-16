# Stage 2 - Offer enumeration

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Custom-work offers are read from the applications seam:
  `state.programsState.applications` entries shaped
  `custom_offer:<key>:<rate>:<units>:<licence>` (finance.ts:2765-2810), matching
  `lat.md/enterprise-economics.md#Ancillary income`.
- Rate and units are validated as positive safe integers before use
  (finance.ts:2799-2804); the caller cannot supply them (they are echoed in
  `ignoredArgs`, finance.ts:2844-2846).
- A licence-gated offer refuses without the `custom_work_licence` flag
  (finance.ts:2830-2842).

## What is broken or missing

- The agent cannot enumerate offers by reading them: no observation or read tool
  lists posted `custom_offer:` entries. It must guess an `offerId` or learn it
  from a prior error (`NO_OFFER` echoes no list).
- When no offers exist the call returns `NO_OFFER` with "no ancillary income
  offers are currently modeled" (finance.ts:2859-2868) - a dead end with no
  enabling tool.

## Fix

- Publish posted offers in the observation (or a `get_ancillary_status` read)
  with id, rate, units and licence requirement, and add `enablingTool` to the
  `NO_OFFER` refusal.
