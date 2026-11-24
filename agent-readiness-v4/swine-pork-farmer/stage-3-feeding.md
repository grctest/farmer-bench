# Stage 3 — Feeding (v4)

**Works.** `SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`, `assessBunkSpace`, `heatIntakeFactor` and calibrated `feedForGainKg` are live through `CALIBRATED_SPECIES_BY_ID` (`src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-husbandry.ts:145,181,277,332`, SP-7 FIXED). A complete ration returns `outputMultiplier: 1`, and a single season reaches market weight under calibrated growth (v3 probe: 7 kg → 131.9 kg by day 153).

**Still-open.** `herdDiscipline` early-returns for unmanaged herds (`src/farmbench/engine/livestock-husbandry.ts:49,179`), so ration/switch/bunk/heat scoring only applies once feed is recorded (SP-9 residual). `components` stamps `herd.feedLot.components` but does not consume multiple lots (SP-17). Source-verified, runtime not re-probed.
