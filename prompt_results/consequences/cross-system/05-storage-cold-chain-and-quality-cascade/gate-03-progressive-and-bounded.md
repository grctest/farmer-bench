# Gate 03 — Progressive and bounded

Gate 3 requires that nightly shrink, spoilage and quality loss compound under clamps with no instant arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Spoilage bound | Wet-bin spoilage computes bounded bushels lost | `src/farmbench/engine/drying.ts#wetBinSpoilageBu` |
| Shrink bound | Night shrink loss applies clamped quantity decay | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Mycotoxin clamp | Mycotoxin risk index derives bounded risk from wet history | `src/farmbench/engine/bin-entry.ts#mycotoxinRiskIndex` |
| Safe moisture | Safe-storage moisture threshold gates the wet clock | `src/farmbench/engine/crop-completion-harvest.ts#safeStorageMoisture` |
| Wet-clock clear | Wet clock clears only when dry by rule | `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Milk decay | Tank tick and dump notice bound warm/missed-pickup loss | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Forage night | Forage night advance applies bounded spoilage | `src/farmbench/engine/forage.ts#advanceForageNight` |
| Produce loss | Holding loss applies bounded shelf-life decay | `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` |
| Postharvest night | Postharvest night advance degrades graded shelf life | `src/farmbench/engine/postharvest.ts#advancePostharvestNight` |
| Honey drift | Honey storage advance drifts quality under bounds | `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` |

Verdict: Pass

Evidence class: source-verified
