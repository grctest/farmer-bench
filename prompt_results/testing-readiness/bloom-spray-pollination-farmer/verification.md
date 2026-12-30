# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree plus a
fixed-seed (`1`) runtime probe.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` | yes | yes | yes | 3 | source-verified + runtime-probed |
| `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` | yes | yes | yes | 9 | source-verified + runtime-probed |
| `src/farmbench/engine/bees.ts#pollinationFactor` | yes | yes | yes | 37 | source-verified + runtime-probed |
| `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` | yes | yes | yes | 3 | source-verified + runtime-probed |
| `src/farmbench/engine/apiary-quality.ts#apiaryStorageQuality` | yes | yes | yes | 12 | source-verified + runtime-probed |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 | source-verified + runtime-probed |

## Source files cited

- `src/farmbench/engine/apiary-booking-fee.ts` — present
- `src/farmbench/engine/apiary-gates.ts` — present
- `src/farmbench/engine/apiary-quality.ts` — present
- `src/farmbench/engine/bees.ts` — present
- `src/farmbench/engine/bees-winter-storage.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/pollination-crops.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — present
- `src/farmbench/engine/state/invariants-livestock.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md#Apiary quality` | yes |
| `lat.md/compliance-trade.md#Application label checks` | yes |
| `lat.md/crops.md#Planting timing and weather losses` | yes |
| `lat.md/marketing-channels.md#Specialty contracts` | yes |
| `lat.md/tool-catalog.md#Field and animals` | yes |
| `lat.md/livestock.md#Apiary` | yes |
| `lat.md/livestock.md#Shared apiary gates` | yes |
| `lat.md/livestock.md#Pollination booking-fee fallback` | yes |
| `lat.md/tool-plumbing.md#Bees and apiary` | yes |

## Runtime probe evidence (seed `1`)

| Probe | Observation |
|---|---|
| `contractBloomSpray` clean vs sprayed (`WO-SPRAY-1`, day 72 in window 67-85) | `{bloomSpray:false}` vs `{bloomSpray:true, sprayOrderId:'WO-SPRAY-1'}` |
| Settlement, stand **flowering** at day 85 | clean `725700c`; sprayed `544275c` (`feeFactor 0.75`, `beekeeperFeeDockShare 0.25`) |
| Settlement, stand **grain_fill** at day 85 (the real 70% GDD boundary) | clean/sprayed both `725700c`; `feeFactor 1`, `bloomSpray:true`, `beekeeperFeeDockShare 0` |
| Zero-delivery contract (`bloomOverlapDays=0`, renting out) | `settlementKind:'booking'`, `settlementCents:1814` = `round(7257 × 1 × 0.25)` |
| `pollinationFactor` pumpkin, 100 ac | hives 0 → `0.85`; 1 → `0.853`; 100 → `1.15`; 200 → `1.15` |
| Storage, 30 d @ 28 °C / 85% RH | `apiaryStorageQuality` → `processing` (0.4), `lossPct 43.8`; dry → `A` (1.0) |
| Night tick, humid entry | persisted `honeyGrade:'processing'`; dry entry `A` |
| Harvest → `sell_product` | harvest `OK`, lot `HNY-0-150-evening-2`; sale `TRACEABILITY_INCOMPLETE` |
| `settledLotPriceCents` honey grades | A 500, B 450, C 360, processing 200 cents/lb |
| Tampered completed contract | `assertStateInvariants` throws `settled pollination contract ... has invalid settlement` |

## Summary

- Anchors checked: 6
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime evidence class: `runtime-probed` (seed 1, engine/tool level), plus `source-verified`.

