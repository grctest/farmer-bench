# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`seed = 1`) runtime probes plus static anchor verification.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/manure-storage.ts#registerManureFacility` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#dailyManureKg` | yes | yes | yes | 4 |
| `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#haulManure` | yes | yes | yes | 4 |
| `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_PATHOGEN` | yes | yes | yes | 2 |
| `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |

Additional wiring symbols checked:

| Symbol | File | Role |
|---|---|---|
| `assertManureStorageMassConservation` | `src/farmbench/engine/state/manure-invariants.ts:322` | mass conservation (hub `invariants.ts:208`) |
| `manureAlerts` | `src/farmbench/engine/manure-storage.ts:1162` | pre-overflow alerts |
| `daysToFull` | `src/farmbench/engine/manure-storage.ts:698` | fill countdown |
| `uncollectedCarcassCount` | `src/farmbench/engine/predation.ts:188` | carcass coupling |
| `advanceDisposalCompounding` | `src/farmbench/engine/livestock-husbandry.ts:1700` | Night compounding sweep |
| `noticeEnablingTool` | `src/farmbench/engine/observe-alerts.ts:5676` | `MANURE_OVERFLOW → manage_manure` |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/environmental-systems.md#Manure storage and valorization` | yes |
| `lat.md/environmental-systems.md#Waste handling` | yes |
| `lat.md/livestock-systems.md#Predation and barn hygiene` | yes |
| `lat.md/invariants.md#Sensing, water, waste, manure` | yes |
| `lat.md/finance.md#Night settlement` | yes |

## Runtime probes

Commands (from repository root):

```sh
bun prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/probes/probe-pit-overflow.seed1.ts
bun prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/probes/probe-invariants-dispatcher.seed1.ts
```

Outputs saved alongside the scripts as `.out` (stderr `.err` is empty). Summary:

| Probe | Observed |
|---|---|
| Daily accrual + overflow (`probe-pit-overflow`) | 15 kg/day fill; day-2 overflow charge 12,000c; clampLoss 15/day; no repeat charge days 3–8 |
| Mass conservation (`probe-invariants-dispatcher`) | 10 kg double-debit rejected; 10 kg mass mint rejected; haul 1 kg conserved |
| Haul/register rejection codes | `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `NOT_FOUND`, `ALREADY_CONTAINED` |
| Carcass compounding (`probe-pit-overflow`) | 3,375 / 5,063 / 7,594c over three Nights; same-night replay 0c; 30000c cap |
| Enteric pathogen (`probe-invariants-dispatcher`) | 2/12 seeds produced `pathogen: 'enteric'` |
| Predation coupling (`probe-pit-overflow`) | multiplier 1 → 1.02 (1 carcass) → 1.06 (3 carcasses) |
| Observation warning (`probe-pit-overflow`) | `daysToFull: 1` and `manure:full` alert at 0% fill; `MANURE_OVERFLOW` notice enabling tool `manage_manure` |
| Dispatcher path (`probe-invariants-dispatcher`) | `manage_manure register` OK; three `advance_one_day`; day-4 overflow notice present |

## Summary

- Anchors checked: 9 prompt anchors + 6 wiring symbols; missing: 0
- lat.md references unresolved: 0
- Runtime probes executed: 2 (seed 1; enteric seed sweep 1–12)
- Evidence classes: `runtime-probed`, `source-verified`

