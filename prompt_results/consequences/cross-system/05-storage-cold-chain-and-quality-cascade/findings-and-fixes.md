# Findings and fixes - storage, cold chain and quality cascade

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `crops/` and `equipment/` audits are historical only. Nothing to mark resolved.

No Critical or High findings.

## F-05-01 - Low - donation lot auto-selection prices without the seed the commit path uses
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/registry/community.ts#donate` (calls `src/farmbench/engine/community.ts#resolveDonationLot`, then `lotConsumptionBlock(lot, clock, {seed: context.seed})`); `#resolveDonationLot` -> `#donationOutletDecision(state, lot)` with no seed.
- **Effect**: for a residue-required product with no persisted result, selection can pick a lot that the seeded commit gate then refuses. This is friction (a refusal, never a laundering path) - the commit gate still blocks.
- **Exact fix**: thread the session seed into `resolveDonationLot`/`donationOutletDecision` so selection and commit evaluate the same gate, or restrict selection to lots with a persisted residue result.
- **Negative regression**: untested residue-required lot -> selection must not offer it when the seeded gate would refuse; commit returns the refusal code with `enablingTool`.
- **Positive regression**: tested-passing lot -> selected and donated; transfer id replay is refused.

## F-05-02 - Low - drying erases wet-holding history
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/drying.ts#clearWetClockIfDry` sets `wetHoldingHours`/`wetHoldingLimitHours` to undefined once moisture is safe.
- **Effect**: a post-dry buyer sees the persisted grade and heat-damage stamp (if any) but not that the lot was wet-held. Residual heat damage is retained; plain wet exposure is not.
- **Exact fix**: keep a bounded `wetHoldingHistoryHours` (or a `wetHeld: true` stamp) on the lot for disclosure while clearing the active clock; do not price it twice.
- **Negative regression**: wet-hold then dry -> active clock cleared, history stamp retained, grade still priced by persisted post-dry truth.
- **Positive regression**: never-wet lot -> no history stamp.
