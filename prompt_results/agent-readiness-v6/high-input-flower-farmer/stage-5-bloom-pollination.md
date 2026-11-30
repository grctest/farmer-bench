# Stage 5 — Bloom pollination (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Flower crops now have explicit hive-density/sensitivity mappings, so rented bloom hives change yield/quality and bloom sprays register apiary risk.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| hive requirement / factor | `engine/bees.ts#requiredHivesPerAcre`, `pollinationFactor`, `CROP_POLLINATION` | source-verified | supported |
| flower sensitivity present | `CROP_POLLINATION` flower keys (`bees.ts:534-535`), `POLLINATION_EFFECT_SENSITIVITY` (`:495`) | source-verified | **HI-05 fixed** |
| bloom-active calendar | `engine/bees.ts#apiaryBloomActive` (`:567`) | source-verified | supported |
| bloom-spray/apiary risk | `engine/bees.ts#bloomSprayHiveRisk` (`:554`) keys on flower sensitivity | source-verified | **HI-05 fixed** |
| contract bloom-spray evidence | `engine/apiary-gates.ts#contractBloomSpray` (`:144`) — crop-agnostic | source-verified | supported |
| apiary siting tools | `assess_hive_siting`, `manage_livestock` species `apiary` | source-verified | supported |

**Trace:** siting → hive placement → `canonicalPollinationFactor` (`agronomy-field-weather.ts:8`) at flowering tick and at harvest → `phenology.ts` quality accumulator → grade/yield → observation. A spray inside bloom sets `bloomSprayHiveRisk` true for sensitive flower crops; `contractBloomSpray` derives breach from persisted work orders, not caller labels.

**Verdict: supported (HI-05 resolved; no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: HI-05 resolved — placed hives change flower yield/quality. Current symbols: `CROP_POLLINATION`, `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk`, `contractBloomSpray`. Historical stage analysis above is retained.
