# Stage 3 — Equilibrium (ambient-humidity aeration farmer)

## Design intent

`lat.md/crops.md#Yield and harvest` and `lat.md/weather.md#Daily weather` imply grain held in a bin should move toward ambient equilibrium moisture when air is moved through it; the agent's edge is reading humidity and choosing airflow hours.

## Exposed / reachable / functional — wired and working (tool-driven)

- The helpers are **called in the live path**, not dead: `aerationEquilibriumMoisturePct` (`src/farmbench/engine/drying.ts:489-504`) and `aeratedMoisturePct` (`:507-526`) are invoked inside `aerateGrainLot` at `drying.ts:902-914`, and again by the read tool `get_storage_status` (`tools/registry/observability.ts:158`).
- `aerateGrainLot` (`:866-983`) validates inputs, caps airflow at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` (`:213`, `:897-900`), computes equilibrium from the passed air temperature/RH, relaxes lot moisture exponentially, posts the fan cost to the `utilities`/`cash` ledger (`:919-927`), and **mutates** lot `moisturePct`, `grade`, `quantity` and `valueCents` with a grade-retention repricing (`:928-967`). It is exposed as `manage_storage action=aerate` at `tools/registry/storage.ts:629-658`, with real weather air via `storageAirForDay`.
- Aeration metadata is persisted (`withAerationMetadata`, `engine/storage-logistics.ts:33-54`), so the agent can see the target it used.
- There is no passive/night EMC drift: moisture only moves when the agent calls the tool. That is acceptable for an agentic lens (the agent is supposed to act), but it means a no-op run never drifts.

## Broken / missing for an AI agent

- EMC is a provisional linear estimate (`4 + RH*0.18 + (20 - T)*0.02`, `drying.ts:501-503`), not a calibrated sorption isotherm; airflow hours and exchange rate are caller-controlled (0–1/h), so a single 24 h × 0.1 call converges ~91% toward equilibrium. No per-day airflow budget beyond the 24 h cap.
- Aeration at `relativeHumidityPct` above ~75% can push grain **wetter** (equilibrium ~17–18%), which is physically plausible but not signalled to the agent as a bad aeration window; there is no `aerationRecommended` flag in observation (stage 1).
- `spoilageAvoidedBu` is computed and returned (`drying.ts:940-947`) only when crossing 14% moisture; it is informational and not a ledger/NAV credit.

## How to fix

Replace the provisional isotherm with the calibrated EMC curve already present in the repo (e.g. `engine/calibrated-weather.ts` drydown/EMC helpers) behind a single shared function used by both `aerateGrainLot` and `get_storage_status`; add an `aerationRecommended` view keyed on equilibrium vs current moisture and ambient RH; add a seeded test that weather-driven aeration of a wet lot strictly reduces `wetHoldingHours`/mycotoxin risk and raises settled value.
