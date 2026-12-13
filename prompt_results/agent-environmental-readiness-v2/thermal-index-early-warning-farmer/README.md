# Thermal-index early warning - agentic readiness audit

Lens: can an AI agent run a 365-day season through the public tool surface
while THI and wind-chill flag dangerous herd conditions before losses land -
computing the indices from daily weather, watching the danger thresholds, and
acting on warnings? And do the warnings reach the agent at all?

Fresh source-only audit. No runtime probe, dispatcher probe or live model
provider was run (RULES.md), so runtime behavior is **not re-probed**. The
earlier run in this folder was re-read and replaced; every carried finding was
re-checked against the current tree.

## Documents

| Doc | Stage | Main sources |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Daily weather, THI, wind chill, thresholds, herd exposure | `livestock-depth.ts:254-305`, `observe-views.ts:3548-3570` |
| [02-heat-index.md](02-heat-index.md) | `heatStressIndex`, heat danger band from tMax | `livestock-depth.ts:261-282`, `livestock-breeding.ts#thiConceptionPenalty` |
| [03-cold-index.md](03-cold-index.md) | `coldStressIndex`, wind-chill danger band | `livestock-depth.ts:284-296`, `livestock-tick.ts:241-252` |
| [04-danger-flags.md](04-danger-flags.md) | `stressIsDangerous`, threshold crossings, when warnings fire | `livestock-depth.ts:298-305`, `HEAT_DANGER_THI`, `COLD_DANGER_WINDCHILL_C` |
| [05-delivery.md](05-delivery.md) | Do indices and flags reach the agent before losses? | `observe.ts#buildObservation`, `foundation.ts:567-598`, `observe-alerts.ts` |
| [06-response.md](06-response.md) | Do warning-driven actions mutate herd state? | `livestock-tick.ts#thermalReserveForHerd`, `manage_livestock` microclimate/shelter |
| [07-profit.md](07-profit.md) | Is early response rewarded or are indices cosmetic? | `runner/lifecycle-drivers-environmental.ts`, `livestock-ration.ts#heatFactorForHerd` |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | all of the above |
| [verification.md](verification.md) | Method, evidence classes, limits | - |

## Verdict

**Partially ready.** The index helpers are live: THI and wind chill are computed in the tick, the herd observation and `get_herd_status`, cold danger drives a real wind-chill mortality/health add-on, and THI drives a conception penalty. But the broiler heat-window alert can throw past year end and crash the observation, the published THI-80 heat threshold has no live caller (a temperature rule is used instead), the danger booleans carry no enabling tool, and the thermal counterfactual is an unlabelled herd-state proxy.

Counts: **1 High, 2 Medium, 3 Low** - see [findings-and-fixes.md](findings-and-fixes.md).
