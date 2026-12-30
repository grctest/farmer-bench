# 01 — Orientation

Stage goal: the agent can discover pollination-contract offers, inspect existing contracts, and
read the crop bloom stage of a field so a rental can be timed to flowering.

## Tool surface

- `manage_bees` (domain `apiary`, `src/farmbench/tools/livestock/apiary.ts`) routes the actions
  `offers`, `accept_contract`, `cancel_contract`, and `inspect_contracts` to
  `manageApiaryContracts` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:233`).
  The tool description lists all four actions.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:504`) publishes the crop
  stand `stage`, and while the stand is flowering also publishes a `pollination` block:
  realized `pollinationFactor`, `hivesRequired`, `requiredHivesPerAcre`, `hivesEffective`,
  `bloomSprayHiveRisk`, and a `pollinationDeficit` entry (`code: 'pollination_deficit'`) with
  `enablingTool: 'manage_bees'` (lines ~800–875).
- `get_fields` and `get_observation` surface the stand stage through `FieldObservation`.
- `get_apiary_quality` exposes the per-colony `ApiaryObservation` contract fields
  (`src/farmbench/engine/observe.ts:2445+`): `contractId`, `contractStatus`, `contractDirection`,
  `contractFieldId`, `contractCropId`, `contractedAcres`, `requiredHives`, `coverageShortfall`,
  `settlementCents`, `feeFactor`, `pollinationDelivered`, `settlementRisk`,
  `contractDaysRemaining`, `contractSettlementDue`, and `bloomOverlapDays`.
- `get_field_status` / `get_observation` include the crop `stage` and the `predictedFloweringDay`
  (`field.cropStand`).

## What works

- Offer windows are visible through `manage_bees action=offers`; each offer returns
  `offerId`, `startDay`, `endDay`, `feeCentsPerHive`, `maxHives`, `fieldId`, `cropId`,
  `acres`, `requiredHives`, and `settlementRisk`.
- `inspect_contracts` returns the persisted `state.apiaryContracts` array.
- Bloom stage is reachable both as the field's current `stage` and as the GDD-derived
  flowering window in each offer's `startDay`/`endDay` and `settlementRisk`.
- The observation layer publishes `ApiaryObservation` contract terms, so an agent is not
  forced to remember the accepted offer.

## What is broken or missing

- No single "next action" pointer tells the agent that a newly-planted pollination crop now
  generates fields-bound offers; the seller must call `manage_bees action=offers` and look.
  `get_field_status` surfaces `pollinationDeficit` only *while* the stand is flowering.
- `pollination` in `get_field_status` is omitted until `stand.stage === 'flowering'`, so the
  agent cannot see the bloom expectation while in vegetative stage from `get_field_status` alone.
  It can rely on `manage_bees offers` (which projects the window), but the two readouts are not
  presented together.

## Verification

- Evidence class: `source-verified` for the tool routing and observation fields; `runtime-probed`
  for `manage_bees offers` returning field offers and `get_field_status` compiling against the
  current observability code.
- Anchors: `apiary.ts`, `registry-apiary-contracts.ts#manageApiaryContracts`,
  `observability.ts` pollination block, `observe.ts#ApiaryObservation`.
