# Stage 1 - Orientation

## What works (source-verified)

- `get_apiary_quality` reports colony strength, feed/water reserves, queen status, mite load, winter risk and storage issues through `apiaryObservationProjection`; `get_bee_treatment_guard` reports withdrawal windows.
- Observation alerts include low water, forage dearth and starvation-adjacent notices.
- Feed stores are a persisted colony field with a feed ETA (`beeFeedTicksRemaining`) and the winter ration target is catalog-backed.

## Gaps for an agent

- The next queen checkpoint (days 30/120/240) is not exposed in the readout, so the agent cannot anticipate when a queenless colony will be re-checked (the prompt's caveat).
- Mite load is stored 0..1 but not shown with the treatment window remaining in one place (Low).

## Verdict

**Exposed and functional** for most colony state.
