# Stage 5 — Response

Can the agent scout, replant or file insurance on the damaged fields, with
severity driving the decision?

## What works

- `scout_field` exists in the field-work tool registry, and the observation
  alerts surface hail damage (prompt note: H-04 hail damage alert resolved).
- Failed stands (including hail-killed young stands) can be replanted:
  `replant_field` is wired (`water-operations.ts#applyReplantFieldCompletion`,
  `replantFieldWorkOrderAlias`), and `applyPlaybookAssetEffect` handles the
  `replant_squeeze` playbook.
- Insurance-style loss pricing exists through `eventLossCents`
  (`events-breadth.ts:128`) and `non-crop-insurance.ts:646`.

## What is broken or missing for an AI agent

- **The agent cannot see which field was hit.** Without a per-field swath read
  (Stage 1), scouting cannot be targeted; the agent must scout blindly.
- **Replant is gated on the *first* failed stand.** `applyReplantFieldCompletion`
  (`water-operations.ts:752-767`) finds `state.fields.find(stage === 'failed')`
  and only proceeds if its id equals the requested field. If several fields
  failed from one swath, only the first (in array order) can be replanted; the
  others return unchanged.
- **Insurance is not hail-specific.** There is no documented hail claim path
  keyed to `hail`; losses go through the generic event-loss pricing.
  [Enhancement-pass correction: `hail` is one of the `PREVENTED_PLANTING_EVENT_IDS`
  (`insurance-engine.ts:92-100`) and a generic crop-loss claim path exists
  (`reportCropLossNotice`, `:799-845`). The real gap is hail attribution and
  per-field loss, not the absence of any claim route - see corrected HS-07.]

## Fix

1. Surface per-field swath intensity and damage (Stage 1) so scouting is
   targeted.
2. In `applyReplantFieldCompletion`, check the requested field itself is failed
   rather than comparing to the first failed field in array order.
3. Document (or add) a hail claim route keyed to the event's per-field loss.
