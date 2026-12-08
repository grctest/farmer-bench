# Verification — skid loader pallet forks

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## Evidence classes

| Class | Notes |
|---|---|
| source-verified | catalog row, construct gate, completion, wear, repair, sale, NAV |
| committed-artifact | construction economics note |
| runtime-probed | none |
| historical | configure-before-bind friction |

## Queries used

- `skid_loader_bucket|skid_loader_blade|skid_loader_forks|flower_cutter`
- `constructAttachmentGate|CONSTRUCT_CONDITION_GAIN_PCT|ATTACH_SWITCH_HOURS|SWITCH_TRAVEL_KMH`
- `USED_MACHINE_HOURS|USED_MACHINE_CONDITION`
- `ATTACHMENT_CONSTRUCT_SUITABILITY`

## Verified

- Distinct T1 `construct` row, 1.2 m, 165000/82500/4400, 0-day lead
  (`equipment.json:499-526`).
- Used mint 58/2000 h (`machinery.ts:639`; `tools/registry/machinery.ts:1154-1156`).
- 0.5 h switch, 8 kph (`machinery.ts:761`, `:766`).
- `lift/carry` suitability and refusal of other sub-tasks
  (`application-constraints.ts:1998`, `:2028-2036`).
- Idempotent construct completion (`infrastructure-assets.ts:1466-1507`).
- Sale/NAV (`machinery.ts:488-580`, `scoring.ts:801`).

## Not verified

- No runtime probe of configure→construct→repair→sale.
- Economic value given base-loader redundancy.
- Configure-before-bind behaviour in the current dispatcher.

## Enhancement pass

Re-verified against the current tree (read/grep only, no dispatcher):

- Catalog row and literals: `equipment.json:499-526` (1.2 m, 165000/82500/4400,
  `capabilities:["construct"]`, `lead_time_days:0`, null fuel fields).
- Suitability: `application-constraints.ts:1993-2000`; base loader grants all
  four sub-tasks at `:1999`, forks only lift/carry at `:1998`.
- Configure/activation: `configure_machine` at `machinery-configure.ts:37`;
  gate at `engine/scheduler/machine-capability.ts:111`; attachment binding at
  `registry-work-order-activation.ts:1268-1275` and `:1482-1510`; rendered
  signature `providers/prompt.ts:187`.
- Construction completion: `infrastructure-assets.ts:1439-1508`;
  `CONSTRUCT_CONDITION_GAIN_PCT` at `:110`; caller at
  `crop-operations.ts:1542-1550`.
- Fuel/wear: `defaultFuelCapacityL` `machinery.ts:1440-1455`;
  `ATTACH_SWITCH_HOURS` `:761`; `SWITCH_TRAVEL_KMH` `:766`.
- Used mint: `USED_MACHINE_CONDITION` `machinery.ts:639`;
  `tools/registry/machinery.ts:1154-1156`.

Queries used: `skid_loader_forks`, `ATTACHMENT_CONSTRUCT_SUITABILITY`,
`CONSTRUCT_CONDITION_GAIN_PCT|applyStructureConstruction`,
`defaultFuelCapacityL|ATTACH_SWITCH_HOURS|SWITCH_TRAVEL_KMH|USED_MACHINE_*`,
`applyMachineWear|repairQuoteCents|applyMachineLayUp|MACHINE_LAY_UP_COST_CENTS`,
`buy_machine|sell_machine|checkMachineConfigure`.

Evidence-class summary: all re-checked claims source-verified; FRK-03 kept
historical/Needs-runtime because the closed-schema admission of `attachmentId`
cannot be settled without the dispatcher. No runtime probe was performed.
