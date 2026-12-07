# Verification — flower cutter

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## Evidence classes

| Class | Notes |
|---|---|
| source-verified | catalog row, exact scope, no-combine gate, crew/specialty, wear, repair, lay-up, resale, NAV |
| committed-artifact | economics note |
| runtime-probed | none |
| historical | the prompt's "no entry / FC-01 High" premise, rechecked and found stale |

## Queries used

- `skid_loader_bucket|skid_loader_blade|skid_loader_forks|flower_cutter`
- `EQUIPMENT_OPERATIONS|cut_flowers|WORK_ORDER_OPERATIONS|SPECIALTY_FOR_OPERATION`
- `flowerHarvestHeaderAllowed`
- `constructAttachmentGate|CONSTRUCT_CONDITION_GAIN_PCT`
- `USED_MACHINE_HOURS|USED_MACHINE_CONDITION`

## Verified

- Single `flower_cutter` entry with
  `crop_scope: ["cut_flowers","sunflower_flowers"]`, 7-day lead, tractor
  mount, required 55 hp (`equipment.json:749-774`).
- `cut_flowers` is an equipment operation (`catalog/equipment.ts:29`), a
  schedulable work-order operation (`work-orders.ts:93`) and maps to the
  `flower_cutter` specialty (`index.ts:258`).
- Hand-cut crew 4 / 12 h/acre / 48000¢/acre (`capacity.ts:180-186`,
  `labor.ts:20`).
- No-combine rule via `headerCoversCrop` (`machinery.ts:967`) and
  `flowerHarvestHeaderAllowed` (`machine-capability.ts:870`).
- Bloom-window gating and cutting plan (`crop-zones.ts:296`, `:506-545`,
  `:711-725`).
- Shared wear, service, repair, lay-up, cold-start, resale and NAV paths.

## Not verified

- No runtime probe of buy→configure→cut→sell.
- Profitability and second-season repeatability.
- The prompt's Critical-absence and FC-01-High premises, which current source
  contradicts.
