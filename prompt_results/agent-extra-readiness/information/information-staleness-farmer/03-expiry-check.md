# Stage 3 - Expiry check

Verdict: **works**. `infoNotExpired` is the shared, live freshness predicate.

## What the stage promises

`infoNotExpired` gates whether a record is still usable, and is consulted live.

## What the code does

- `src/farmbench/engine/info-state.ts#infoNotExpired` (323-332) compares absolute
  days: `current <= expires`, i.e. inclusive - a record expiring today is still
  current (documented at `lat.md/information-programs.md#Information dating`).
- Live consumers include:
  - advice reads: `activeAdviceReads` (239-253) and `staleRead`
    (info-advice.ts:213-231);
  - advice signals: `adviceSignalFresh` (`src/farmbench/engine/market-advice.ts:216-228`)
    used by `adviceSaleDecision` (488-511);
  - imagery: `imageryFresh` (`src/farmbench/engine/imagery.ts:94-101`) used by
    `applyImageryPrescription` (269-283);
  - sensors: `activeSensors` (`src/farmbench/engine/info-sensors.ts:156-169`);
  - subscriptions: `activeSubscriptions`
    (`src/farmbench/engine/info-subscriptions.ts:126-140`).
- Expired advice is also surfaced as an alert in the observation
  (`src/farmbench/engine/observe-alerts.ts:2823-2843`).

## What works

- Expiry is checked before a record is used for a decision (sale signal,
  prescription, multiplier), not only after the fact.
- Inclusive semantics are consistent between the predicate and the docs.

## What is missing

- The sensing mirror (`state.sensors`) has no expiry and the irrigation advice
  advice does not consult the predicate (see the owned-sensor audit SN-03);
  that is outside this prompt's advice/imagery lens but is the same class of
  bug.

Runtime: **not re-probed**.
