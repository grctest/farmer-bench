# Stage 5 - Pollinators and storage

## Intended behavior

Before a bloom spray the agent notifies beekeepers, and stored pesticide loses efficacy past its shelf life so old chemistry is less effective. `lat.md/compliance-trade#Sprayer hygiene and changeover` says `notifyPollinators` and `storageEfficacyFactor` "cover notices and expiry"; `lat.md/community-welfare#Community standing` makes sensitive neighbours (including beekeepers) part of drift standing.

## What works now (probe/code verified on seed 1)

- `manage_sprayer {action:'notify', fieldId, apiaryId}` writes a bounded `PollinatorNoticeRecord` with an id, field, apiary, and date (`src/farmbench/engine/sprayer-hygiene.ts:376-407`; `MAX_POLLINATOR_NOTICES = 12`, `:32`). Probe P1b: valid field `F-001` returned `OK` with `notices:1`; an unknown field returned `UNKNOWN_FIELD` with no row written.
- `manage_sprayer {action:'inventory', ...}` stores a dated lot with `expiryDay` derived from shelf life (`sprayer-hygiene.ts:409-444`), and `storageEfficacyFactor` returns 1 while fresh then declines by `overdueDays/180` to a floor of 0.5 (`:446-461`). Probe P1b/storage: a batch with 1-day shelf life showed `efficacy:1` on day 1 and `efficacy:0.783` on day 41 (39 days past expiry), i.e. `1 - 39/180 = 0.783`.
- Expired stock produces an agent-visible alert (`sprayer-hygiene.ts:488-498`, wired at `src/farmbench/engine/observe.ts:925`); probe confirmed the `sprayerhygiene:expired:...` alert after day 41.
- `manage_sprayer status` reports `pollinatorNotices` and per-product storage `expiryDay`/`efficacy` (`src/farmbench/tools/registry/sprayer-hygiene.ts:145-155`).

## What is broken or missing now

- **F-03 HIGH (NEW): the pollinator notice is bookkeeping only.** `notifyPollinators` appends a row and nothing reads it: a grep for `notices` on the hygiene seam finds only the tool's `status` read. The label's pollinator refusal in `applySprayLabelChecks` uses `bloomActive: stage === 'flowering'` and `coloniesForaging: state.apiary.length > 0 && stage === 'flowering'` (`src/farmbench/tools/work-order-label-checks.ts:157-158`), not the notice. Notifying does not make a bloom spray legal, and failing to notify draws no complaint or fine. The persona's "notifying pollinators" step has no gameplay effect.
- **F-03 HIGH (NEW): storage efficacy decay is display-only.** `storageEfficacyFactor` is consumed only by the `status` tool (`src/farmbench/tools/registry/sprayer-hygiene.ts:150-155`); it is not imported by `crop-operations.ts` or `work-order-label-checks.ts`, and no spray efficacy multiplier reads it. The agent sees `efficacy:0.783` but an expired lot still performs at full efficacy at settlement. `CROP_PROTECTION_LABELS` has no shelf-life dimension.
- The inventory path is split: `inventoryPesticide` tracks shelf life on the hygiene seam while the litres actually consumed come from `order_input` inventory lots. A spray consumes the delivered lot regardless of which stored lot expired; there is no link between stored chemistry and the applied product.
- F-09: `fungicide-blight` cannot be stored at all because it is absent from `PRODUCT_MODE` (stage 2).

## Exact fixes

1. Make the notice load-bearing: in `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts:147-163`), require a current-year `PollinatorNoticeRecord` for the field when `bloomActive && coloniesForaging`, and emit a new `POLLINATOR_NOTICE_MISSING` reason/violation kind otherwise. Credit a filed notice on the sensitive-neighbour standing path in `applySprayDriftComplaints` (`crop-interventions.ts:215-292`).
2. Apply storage decay at settlement: import `storageEfficacyFactor` into `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:598-604`) and multiply `baseEfficacy` by it for the applied product (with an `expiredStockOverride` escape that records a `spray_label` violation, mirroring the existing expired-lot path at `:726-751`).
3. Link the hygiene storage lot to the consumed inventory lot (e.g., require `storageLotId` on `spray_field`) so old chemistry is the chemistry actually applied.
