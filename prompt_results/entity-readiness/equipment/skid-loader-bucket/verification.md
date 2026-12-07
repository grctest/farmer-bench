# Verification — skid loader bucket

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
| historical | configure-before-bind friction (from post-remediation notes) |

## Queries used

- `skid_loader_bucket|skid_loader_blade|skid_loader_forks|flower_cutter`
- `constructAttachmentGate|CONSTRUCT_CONDITION_GAIN_PCT|ATTACH_SWITCH_HOURS|SWITCH_TRAVEL_KMH`
- `USED_MACHINE_HOURS|USED_MACHINE_CONDITION`
- `export function buyMachine|export function sellMachine|export function leaseMachineCostCents`
- `ATTACHMENT_CONSTRUCT_SUITABILITY`

## Verified

- Distinct T1 `construct` catalog row, 1.8 m, 150000/75000/4000, 0-day lead
  (`equipment.json:441-468`).
- Used mint at condition 58 / 2000 h (`machinery.ts:639`;
  `tools/registry/machinery.ts:1154-1156`).
- 0.5 h switch and 8 kph travel (`machinery.ts:761`, `:766`).
- Suitability `dig/lift/carry` and refusal for other sub-tasks
  (`application-constraints.ts:1996`, `:2028-2036`).
- Idempotent construct completion (`infrastructure-assets.ts:1466-1507`).
- Sale/NAV (`machinery.ts:488-580`, `scoring.ts:801`).

## Not verified

- No runtime probe of configure→construct→repair→sale.
- Economic value of the attachment, given base-loader redundancy.
- Configure-before-bind behaviour in the current dispatcher (historical only).
