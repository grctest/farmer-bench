# Gate 2 - Immediate and stateful

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/action**: overstock placement, skip litter/brooder, fail water, wrong phase ration.
- **Engine mutation**: `src/farmbench/engine/housing.ts#checkHousingCapacity` rejects over-cap
  placement; `advanceHerdForTick` applies reserve shares, heat intake and `conditionDrift`;
  `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` decays litter and debits
  health.
- **Persisted**: head, litter, brooder stamp, reserves, health, disease, phase.
- **Observation**: `HOUSING_FULL`, chore-missed and reserve alerts.
- **Recovery**: thin, feed/water, chores.
- **Ledger/NAV**: cost of chores/feed; weight/harvest value.

Result: **PASS**.
