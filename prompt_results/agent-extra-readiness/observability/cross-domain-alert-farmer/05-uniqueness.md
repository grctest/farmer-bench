# Stage 5 - Uniqueness

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- At the prompt layer, `src/farmbench/providers/prompt.ts#selectPromptAlerts`
  deduplicates by id, keeping the highest severity and counting duplicates
  (prompt.ts:282-320), and the dropped count is recorded as `alertsDropped`
  in the prompt window.
- Alert ids are constructed per source with stable prefixes (for example
  `ZONE_STRESS_ALERT:field:zone`, `imagery:<order>`, `pest:...`), which keeps
  most feeds disjoint.

## What is broken or missing

- The observation merge itself keeps duplicates (stage 3): the agent's raw view can contain the same id twice, inflating the list and the prompt before the prompt dedupes it.
- There is no invariant asserting alert-id uniqueness within the merged observation, so duplicate ids are neither rejected nor reported there.
- Ids are not guaranteed stable across rebuilds when a message includes a changing number (for example a pressure percentage) - a feed that embeds values in the id would defeat dedupe.

## Fix

- Dedupe at the merge and add a unit assertion `new Set(alerts.map(a=>a.id)).size === alerts.length`. Keep ids event-key based (as `stableNoticeId` does for notices).
