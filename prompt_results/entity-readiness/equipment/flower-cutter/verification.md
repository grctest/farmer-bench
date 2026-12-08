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

## Enhancement pass

Re-verified in current source (no runtime probe; seed 42, current ruleset,
"standard diversified farm", 365 days; runtime not re-probed):

- Catalog row and literals: `equipment.json:749-774` (name, tractor mount, 55 hp,
  2.4 m, 2.5 ac/h, scope `[cut_flowers, sunflower_flowers]`, prices, 7-day lead,
  null fuel fields, provenance estimate/low).
- Schedulability and specialty: `scheduler/work-orders.ts:93`,
  `scheduler/index.ts:258`, `workforce.ts:34`.
- Crew/hand-cut labour: `scheduler/capacity.ts:180-186`, `labor.ts:19-24`.
- No-combine/flower-scope gates: `machinery.ts:967`, `machine-capability.ts:867-903`,
  `application-constraints.ts:1478`.
- Machinery paths cited by the stages: `machinery.ts:488,832,994,1025,1298,1399,
  1491-1500,1822`; `machinery-logistics.ts:1394`; `machinery-system.ts:2318`.
- New: `labor.ts:210-216,243-245` with `crop-completion.ts:1518-1529,1605-1626`
  (posting-key collision) and `crop-zone-commit.ts:461-500` vs
  `crop-completion.ts:1445-1478,1520-1526` (zoned cut bypass).

Could not verify: dispatcher success, profitability, second-season persistence
(runtime not re-probed).

Queries used: `flower_cutter`, `cut_flowers`, `flowerCutPostingKey`,
`postFlowerCutLabour`, `handHarvestLabourRequirementForCrop`,
`flowerHarvestHeaderAllowed`, `headerCoversCrop`, `MACHINE_LAY_UP_COST_CENTS`.

Evidence classes: source-verified (all re-checked claims and new findings);
runtime-probed none; committed-artifact none; historical none.
