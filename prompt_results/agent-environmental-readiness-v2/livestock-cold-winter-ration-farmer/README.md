# Agent environmental readiness — livestock cold-winter ration farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is freezing weather, wind-chill, winter housing and rations deciding survival. No live provider was invoked.

Evidence labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. All six stale findings were re-checked and still reproduce; see `findings-and-fixes.md`.

Overall verdict: **Mechanically live, perceptually inconsistent.** Cold uplifts, winter rations, bedding demand, wind-chill danger and reserve-driven mortality are real and settled. But confined housing silently assumes heated water, `get_herd_status` is regime-blind, its bedding-dry window (2 days) contradicts the engine's 7 days, cold uplift is unreachable outside the winter season, wind-chill shelter factors are duplicated literals, and the infinity cover-days sentinel is published without a flag.

## Stage index

1. [Orientation](stage-1-orientation.md) — cold forecast, wind-chill, reserves, housing.
2. [Cold uplift](stage-2-cold-uplift.md) — per-species demand raise.
3. [Winter ration and housing](stage-3-winter-ration-and-housing.md) — mutating state.
4. [Bedding](stage-4-bedding.md) — multiplier and allocation.
5. [Wind-chill danger](stage-5-wind-chill-danger.md) — thresholds before losses.
6. [Reserves and mortality](stage-6-reserves-and-mortality.md) — cover days and settlement.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
