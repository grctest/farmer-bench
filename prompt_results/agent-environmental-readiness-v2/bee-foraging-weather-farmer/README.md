# Bee-foraging-weather farmer — environmental readiness audit

Narrow-lens audit of FarmBench agentic readiness for a honey-focused apiary operator: an AI agent playing a full 365-day season through the public tool surface, establishing and placing hives, watching daily temperature, rain and wind, timing colony work and harvest around flyable days, and feeding colonies when weather blocks nectar flow. Crop agronomy, cattle, poultry, greenhouse and marketing are out of scope except where pollination needs a crop field or weather changes honey gain.

Fixed-seed persona (`--seed 1`), public tools only, no live model provider.

## Verdict

**Pass with caveats.** (original verdict -> enhanced verdict: Pass with caveats -> Pass with caveats;
re-verified, one Medium observation finding added.) Weather-gated foraging is live and consequential: `forageIndex` combines bloom temperature bands, wind, rain, frost, smoke and drought and is consumed both by the daily colony update (through `updateColony`'s `forageWeather` multiplier on honey gain) and by pollination-contract settlement; `forageWeatherFactor` is live through the canonical pollination path; the temperature bands are ordered and real. The gaps are that the prompt-cited `pollinationForageWeather` is still a dead helper, honey grade is not weather-driven, the out-of-band temperature floor is 0.2 rather than zero, and two different temperature models are used for the same "forage weather" concept.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-placement.md](stage-2-placement.md)
- [stage-3-flight-gating.md](stage-3-flight-gating.md)
- [stage-4-nectar-collection.md](stage-4-nectar-collection.md)
- [stage-5-pollination-overlap.md](stage-5-pollination-overlap.md)
- [stage-6-harvest-grade.md](stage-6-harvest-grade.md)
- [stage-7-profit.md](stage-7-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 3 |

## Enhancement pass

Re-verified all five original findings against current source (5 confirmed, 0 corrected, 0
invalidated) and added 1 new finding (NEW-01 Medium: the per-hive forage readout uses calendar bloom
while the colony loop uses field bloom). Runtime not re-probed; all evidence is source-verified.
