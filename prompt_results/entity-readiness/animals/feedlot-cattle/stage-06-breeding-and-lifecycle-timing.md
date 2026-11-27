# Stage 6 — Breeding and lifecycle timing (feedlot)

Intent: `cattlePhaseForAgeDays` starter≤90/grower≤365/finisher>365; phase-gap gain penalty 0.8/0.6 consumed; 380→650 kg in 180 d.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Phase boundaries | runtime-probed | `livestock-ration.ts#cattlePhaseForAgeDays:129-136`: 90→starter, 91→grower, 365→grower, 366→finisher. |
| Gap penalty | runtime-probed + source-verified | `cattlePhaseGainFactor:138-146` returns 1/0.8/0.6 by phase distance; probe gap2 (starter vs finisher) = 0.6; live callers `livestock-husbandry.ts:356` and `tools/livestock/registry-livestock.ts:576`. |
| Growth | source-verified | `FEEDLOT_PURCHASE_WEIGHT_KG=380` (`livestock-growth.ts:45`); curve 40→650 kg in 180 d, peak gain 1.5 kg/d, FCR 6; `weightAtAgeKg('feedlot',180)=650` (probed). |
| Horizon note | source-derived | A 180-day finish fits 365 d; because placement starts near 380 kg the age-day bands may classify a finishing pen as starter/grower — the *gap penalty* is what matters, and it is live (prompt's caution addressed). |

## Works / gaps
Phase and penalty are live, not dormant constants. No seeded probe of a broken sequence.

## Fix / regression
Expose `cattlePhase`, `expectedPhase`, `gainFactor` in pen observation. +: matched phase → 1.0; −: broken sequence → 0.8/0.6 gain.
