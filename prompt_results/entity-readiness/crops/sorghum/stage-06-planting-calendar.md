# Stage 6 – Planting calendar: right, too early, too late

**Stage question:** Is the May 15–Jul 5 window with May 25–Jun 20 optimum and day-170 final planting applied, and is a Jul 5 planting with 1,300 GDD able to mature before frost?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – planting tool exposes window | source-verified |
| Reachable | Pass – commit allowed in window | source-verified |
| Executed | Pass – soil-temperature gate and slopes run | source-verified |
| Effective | Pass – late planting lowers yield and voids coverage | source-verified |
| Observable & recoverable | Pass – frost/soil-temp warnings and override | source-verified |
| Settled & durable | Pass – final-planting void factor settled | source-verified |
| Repeatable & economical | Pass – replant and prevented-planting paths | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Window May 15–Jul 5, optimum May 25–Jun 20 | `sorghum.json:11-31` | SV | as documented |
| PLANTING_SLOPES sorghum optimum day 145, −0.6%/day late | `timing-curves.ts:73-77` | SV | matches |
| Calibrated window 145–171, 12 °C soil gate, 0.6%/day after 172 | `timing-curves.ts:375-379` | SV | authoritative |
| Calibrated factor used at settlement | `crop-completion.ts:828` (`calibratedPlantingYieldFactor`) | SV | live |
| Legacy slope still used | `crop-completion.ts:831` (`plantingDateYieldFactor`) | SV | live (non-calibrated crops) |
| Soil temperature gate | `crop-zones.ts:362` | SV | live |
| Final planting day 170 | `timing-curves.ts:960` (`NON_RMA_FINAL_PLANTING_DAYS.sorghum`) | SV | day 170 |
| Coverage void factor | `crop-completion.ts:838,843` (`finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`) | SV | applied |
| Replant window | `REPLANT_TRIGGERS` via `replantTriggered` (`timing-curves.ts`) | SV | present |

## Trace

`plant_crop` → frost/soil-temp assessment (`crop-zones.ts:362`) → `calibratedPlantingYieldFactor('sorghum', janDay)` (or legacy slope) → stand seeded at 70,000 seeds/ac × 0.85 final stand → final-planting coverage check against day 170 → stand established → `predictedFloweringDay` → harvest window.

## Source-verified specifics

- Optimum day 145 = May 25; late tier begins day 172 (Jun 21), consistent with the catalog optimum ending Jun 20.
- A Jul 5 plant (day 186) is inside the window but past day 170, so it is committable free will that voids coverage and takes the −0.6%/day late penalty.

## Gaps

- "Jul 5 + 1,300 GDD reaches maturity before first frost" is a horizon-dependent arithmetic claim I did not run; it depends on the chosen seed's weather year. Not re-probed.
