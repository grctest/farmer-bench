# Stage 5 - Reading delivery

Verdict: **works**. The subscribed reading changes value, not only metadata.

## What the stage promises

The subscribed reading should actually change value rather than only the
reported metadata.

## What the code does

- Advice value: `src/farmbench/engine/info-network.ts#adviceObservation`
  (445-484) computes
  `value = truth*(1+bias) + noise*(1-accuracy)*|truth|`, where the noise passed
  from `info-advice.ts` is already scaled by `fidelityMultiplier`
  (559-596), which includes `adviceSubscriptionMultiplier` (550-555). So a
  subscription changes the delivered `value` and `errorBand`.
- Delivered signal: `src/farmbench/engine/market-advice.ts#advanceAdviceNight`
  (358-485) rebuilds the observation from the stored noise and fidelity
  (384-389) - the fidelity captured at request time includes the subscription.
- Scouting reads: `scout_field_visit` (`info-economy.ts:586-...`) applies
  `scoutingSubscriptionMultiplier` to the observation noise, and appends the
  observation to per-field history.
- Strip trials: `info-economy.ts:949-960` combines sensor and subscription
  multipliers into the trial noise.

## What works

- The effect is on the reading itself (value/error/noise fields), not just on a
  label: the same hidden truth with a lower multiplier produces a different
  published value.
- The fidelity actually used is echoed (`observationFidelity`,
  info-advice.ts:772; `noiseMultiplier` in the scouting advice).

## What is missing

- The exact hidden values behind some readings are already public elsewhere
  (e.g. field moisture), so the improved reading is better but not the only way
  to know the value (see the owned-sensor audit's SN-04). That is a truth
  disclosure, not a subscription defect.

Runtime: **not re-probed**.
