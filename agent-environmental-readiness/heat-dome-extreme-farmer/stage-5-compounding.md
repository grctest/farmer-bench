# Stage 5 — Compounding

The persona's edge depends partly on the dome overlapping other hazards: a compound factor should amplify a heat-dome season rather than treat each event independently. The compounding helper is dead code, the shipped multi-hazard campaigns contain no heat step, and the live agronomy pass multiplies no cross-event factor.

## What works

- A compound helper is defined: `compoundEventFactor(activeCount)` returns 1 for ≤1 active hazard and `min(2, 1+(n-1)*0.25)` above that (`src/farmbench/engine/events.ts:413-419`). [[lat.md/events-markets#Markets and risks#Events]] frames events as a shared stochastic pressure.
- Multi-hazard campaigns are modeled as data: `CompoundDisasterKind` includes `heat_wave` (`weather.ts:974-981`), `COMPOUND_DISASTER_CAMPAIGNS` defines `derecho_recovery` and `wet_spring_chain` with staggered `offsetDays`/`durationDays` (`weather.ts:1002-1064`), and `activeCompoundDisasters`/`compoundDisasterSchedule` resolve active steps for a day (`:1067-1111`).
- Agronomy does apply several event flags to real state: `floodActive` blocks trafficability and cuts water quality, `hailActive` damages physical quality, `drought` adjusts ET and pest/blight inputs, and `pest_outbreak` feeds pest pressure (`agronomy.ts:521-530,779-788,928-961,1002-1018,1124-1146`). These are genuine multipliers on quality, not notices.

## What is broken or missing for an AI agent

- **The compound factor is an acknowledged dead export.** `compoundEventFactor` has no callers in `src/`; it is listed in `scripts/unused-exports-baseline.json:65`, the repository's ratchet of unreferenced exports. `[[lat.md/events-markets#Markets and risks#Events]]` names no live caller either.
- **No shipped campaign contains heat.** Although `heat_wave` is an allowed `CompoundDisasterKind` (`weather.ts:978`), the only two campaigns are `derecho_recovery` (derecho, power_outage, flood, price_spike) and `wet_spring_chain` (flood, fuel_shortage, power_outage) at `:1005-1063`. There is no way to schedule a dome-plus-drought or dome-plus-hail season through data, and no tool exposes campaign scheduling.
- **Event effects are independent, not compounded.** Agronomy tests `isEventActive(state.events, id, tick)` separately for each id (`agronomy.ts:521-530,779-788,939-943,1080-1084`) and multiplies a few fixed factors (`floodActive ? 0.7 : 1`, hail damage) without consulting active-event count. A simultaneous `heat_wave` + `drought` + `flood` gets no `compoundEventFactor` amplification.
- **The dome id is absent from the compounding type.** `CompoundDisasterKind` has `heat_wave` but not `heat_dome` (`weather.ts:974-981`), so even a new campaign could not schedule the catalogued dome itself; there is no bridge from `CALIBRATED_EXTREMES` to campaigns.
- **No agent-visible compound signal.** `buildObservation` emits one alert per active event (`observe.ts:886-892`); it never reports a compound multiplier or warns that hazards overlap, so the agent cannot price the interaction.

## How to fix

- Call `compoundEventFactor` in `createAgronomySystem`: count distinct `isEventActive` ids at the current tick (including `heat_dome`), apply the bounded multiplier to `physicalQuality` or `thermalQuality`, and persist the factor on the stand for audit; remove it from `scripts/unused-exports-baseline.json` once wired.
- Add a shipped `heat_dome_compound` campaign (dome + drought + power_outage, for example) using the real `heat_dome` id added to `CompoundDisasterKind`, and expose a read/scenario hook so a fixed-seed run can actually schedule it.
- Add `activeCompoundFactors` / `compoundAlert` to `buildObservation` with a label naming the enabling action, and a seeded regression asserting a dome+drought stand loses more cumulative quality than either alone.

## Evidence

Source-verified: `events.ts:30-41,413-419`; `scripts/unused-exports-baseline.json:65`; `weather.ts:974-1111`; `agronomy.ts:521-530,779-788,928-961,1002-1018,1080-1084,1124-1146`; `observe.ts:881-892`; `calibrated-weather.ts:261-270`.
