# Stage 5 — Reading delivery

## Question

Does the subscribed reading actually change value, or only the reported noise/lag/cost metadata?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` (lines 25–29) says observability/perturbation change what the model sees, never canonical state, and `lat.md/information-programs.md#Advice and rumours` (lines 7–11) says paid advice observation deliberately omits the hidden `truth` field so the agent receives a noisy read, not ground truth. The persona rule is explicit: "never accept improved metadata as proof that a reading changed".

## What works

- The **advice value genuinely changes**. `get_advice` builds `noise` from the subscribed `fidelityMultiplier` and `stalenessMultiplier` (`info-advice.ts:162-183`) and calls `adviceObservation(source.id, truth, noise)` at line 184. Seed-1, same seed/day/source/topic before vs after `agronomy_service`: `observation.value 519.4 → 517.57`, `observation.error 59.4 → 57.57`. The hidden `truth` is stripped before publication (`info-advice.ts:185-186`), matching the docs.
- The **scouting value genuinely changes and is retained**. `scout_field_visit` passes the subscribed `noiseMultiplier` into `createScoutingRecord` (`info-economy.ts:591-598`), whose `scoutingObservation` redraws each per-key value with the tighter standard deviation (`scouting.ts:198-220`). Seed-1: nitrate `33.315 → 33.905`, `precision 0.45 → 0.643`. The record is stored in `info.scoutingHistory` and mirrored onto the field via `appendFieldScoutingObservation` (`info-records.ts:82-95`).
- Strip trials also consume the agronomy subscription (`info-economy.ts#run_strip_trial:806-830`), so that paid tier tightens a third read family.

## What is broken or missing for an AI agent

- **The delivered advice read is fire-and-forget.** `get_advice` returns the observation in `data.observation` (`info-advice.ts:236-251`) but its only state write is `adviceVisits += 1` (line 231) plus the cash/ledger/hours update (207–234). The value is never written to any field, contract, order, or plan. It is a correct noisy read that the simulation never reuses. (Stage 7 / F2.)
- **The scouting observation's stored `pressure` is decoupled from the tightened reading.** `toScoutingObservationState` (`info-records.ts:68-80`) re-derives `pressure` from `record.observation.values` and `uncertainty` from `record.noiseMultiplier`, so the stored number does move with the subscription (probe stored `pressure 0.2825`, `uncertainty 0.1625`). But the *decision-bearing* scouting path is different: `field-work.ts#scout_field:573-622` tightens only the agent-facing `observed` values with the subscription multiplier, while the `scoutingEntry.treatment` that blocks sprays (`field-work.ts#sprayThresholdBlock:94-122`) is computed from hidden `components` / `epidemiology`, not from the subscribed observation. So even the path that could act on a read does not act on the paid-for version. (F2.)
- **`observedAt` can be a misleading "freshness" signal.** With lag `1 → 0` at year start, both readings report `observedAt {yearIndex: 0, day: 1}` (probe) because the backward offset clamps at day 1; the agent cannot see a timeliness change in the date field even though `lagDays` changed. (F6.)

## Fix

1. Persist the delivered advice observation (value + truth-free error band + observed day) into a bounded `infoNetwork.adviceReads` seam, and have at least one decision consumer read it (stage 7 fix).
2. Make `field-work.ts#scout_field` derive `scoutingEntry.pressure` and `.treatment` from the subscribed `observed` values rather than from hidden `components`, so the paid fidelity reaches the spray decision; keep hidden truth out of the published entry.
3. Replace the clamped `observedAt` with an explicit `observedAtDay = current - lagDays` using absolute-day arithmetic (`src/farmbench/core/calendar.ts#absoluteRunDay`) so a timeliness change is always observable.

## Evidence citations

`src/farmbench/tools/registry/info-advice.ts#get_advice:162-186`, `#state:207-234`, `#data:236-251`; `src/farmbench/engine/info-network.ts#adviceObservation:290-317`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:591-617`; `src/farmbench/engine/scouting.ts#scoutingObservation:198-228`; `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:68-80`; `src/farmbench/tools/registry/field-work.ts#scout_field:543-622`, `#sprayThresholdBlock:94-122`; probe fields `fidelityAndDelivery`, `scouting`, `decisionEffect`.
