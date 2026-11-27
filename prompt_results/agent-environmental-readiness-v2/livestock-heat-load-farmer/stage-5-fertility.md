# Stage 5 — Fertility

**Question:** does ambient heat reach the nightly reproduction pass through `heatFertilityFactor` / `conceptionProbability`?

## Source-verified answer to the prompt's hypothesis

The prompt suspects a "likely dead path." **It is not dead.** Three live paths pass tMax:

1. `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight:227-237` resolves `aiWx = weatherForRunDay({ seed, climate: state.climate, yearIndex: protocol.aiYearIndex, day: protocol.aiDay })` and calls `conceptionProbability({ semenSku: 'standard', heatDetection: 'synchronized', tMaxC: aiWx.tMaxC })`.
2. `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:433-442` (AI) and `:521-530` (natural service) pass `tMaxC` from `dailyWeather` into `conceptionProbability`.
3. `src/farmbench/engine/livestock-genetics.ts:812-819` forwards optional `input.tMaxC` into the same authority.

`conceptionProbability` (`livestock-ration.ts:467-497`) multiplies semen baseline × heat detection × tank factor × `heatFertilityFactor(tMaxC)`, and `advancedReproductionNight` is called from `src/farmbench/engine/labor-system.ts:690`. `lat.md/livestock-systems#Advanced reproduction` confirms "a hotter AI day lowers the chance even for the best protocol."

## Gaps / broken

- Tool-driven AI/natural service uses raw `dailyWeather` (`registry-livestock-husbandry.ts:433`), while the timed-AI night pass uses regime-aware `weatherForRunDay`. Under a heat regime the two authorities disagree on conception probability.
- Ambient heat does **not** enter natural gestation advancement (`advanceHerdGestation`); it only affects service-time probability, so an already-bred cow's later heat spell has no fertility effect.

**Verdict:** works; heat reaches conception on all cited paths, with a regime/read divergence caveat. **Runtime-probed: none.**
