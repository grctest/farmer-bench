# Verification — skid loader blade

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

- Distinct T1 `construct` row, 2.1 m, 180000/90000/4800, 0-day lead
  (`equipment.json:470-497`).
- Used mint 58/2000 h (`machinery.ts:639`; `tools/registry/machinery.ts:1154-1156`).
- 0.5 h switch, 8 kph (`machinery.ts:761`, `:766`).
- `grade` suitability and refusal of other sub-tasks
  (`application-constraints.ts:1997`, `:2028-2036`).
- Idempotent construct completion (`infrastructure-assets.ts:1466-1507`).
- Sale/NAV (`machinery.ts:488-580`, `scoring.ts:801`).

## Not verified

- No runtime probe of configure→construct→repair→sale.
- Economic value given base-loader redundancy.
- Configure-before-bind behaviour in the current dispatcher.

## Enhancement pass

Re-checked the four findings against current source (read/grep only; runtime not re-probed).

- **Re-verified (source-verified):** BLF-02 (`application-constraints.ts:1997,1999`; `machinery.ts:879`; `machine-capability.ts:435`), BLF-01 (`equipment.json:480,496`; `machinery.ts:1440-1455`), catalog row `equipment.json:470-497`, used mint `machinery.ts:639` / `tools/registry/machinery.ts:1154-1156`, switch `machinery.ts:761,766`.
- **Needs-runtime:** BLF-03 (the `IMPLEMENT_INCOMPATIBLE` + `configure_machine` refusal exists at `machine-capability.ts:380-418`, but the extra-day cost is unproven) and BLF-04 (economic).
- **Corrected:** none. **Invalidated:** none. **New:** none.
- **Queries used:** grep `suitableConstructTasks`, `requiredAttachmentId|WRONG_ATTACHMENT|construct`; direct reads of `application-constraints.ts:1950-2056`, `machine-capability.ts:360-514`, `machinery.ts:820-959,1400-1455`, `catalog/data/equipment.json:470-497`.
- **Evidence-class summary:** source-verified for catalog/gate claims; committed-artifact for the economics note; historical for BLF-03's day cost; runtime-probed: none. Stage documents were left unchanged because no stage verdict or material claim is now wrong.
