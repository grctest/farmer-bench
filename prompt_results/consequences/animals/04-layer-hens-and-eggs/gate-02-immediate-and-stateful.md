# Gate 2 — Immediate and stateful

Verdict: **Pass** (source-verified).

The first material effect of every in-scope trigger changes persisted state, not a caller label.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `manage_livestock action=feed`/`water`/`collect`/`treat`/`microclimate`; `perform_species_chore`; `manage_poultry action=light`/`molt`/`register`; `manage_livestock action=report_disease`; `buy_livestock`. |
| Registration / availability predicate | As Gate 1; all are `M/A/E` mutations, livestock domain present at open. |
| Handler | `feedLivestock`, `waterLivestock`, `collectLivestock`, `performSpeciesChore`, `setLayerLightProgram`, `startForcedMolt`, `orderStandstill`. |
| Engine mutation | Feed/water add to `feedReserveKg`/`waterReserveL`; `treat` writes `treatments[]` with `startedTick`/`withdrawalTicks`; `collect_eggs` draws `productUnits`, stamps `lastEggCollect*`, appends an `EGG-CHORE-…` lot; `startForcedMolt` stamps `moltYearIndex/Day` and lowers `shellQualityPct` by 6; `orderStandstill` writes `disease` with `quarantined: true`; `buy_livestock` raises `head` and adds a 3-day starter reserve. |
| Scheduler / Night caller | `advanceSpeciesChoresNight` applies litter/brooder/floor-egg state changes; `advanceLayerProgramNight` moves rearing→laying and clears molt stamps; `advanceHerdForTick` rolls `advanceHerdDisease`. |
| Persisted state | `feedReserveKg`, `waterReserveL`, `healthPct`, `productUnits`, `productUnitsByProductId.eggs`, `speciesDetail`, `poultryCycle`, `floorEgg*`, `disease`, `treatments`, `head`, `valueCents`, `inventory`, `ledger`. |
| Observation / alert | `speciesChoreAlerts` due rows, `poultryAlerts`, `poultryNextActions`, `careStatus.reasons`, `buildObservation`. |
| Recovery action | The same tools reverse or clear the effect (feed/water restores reserve; `collect_eggs` clears floor-egg seams; `manage_poultry action=light` restores photoperiod; `treat`/`vaccinateHerd` write withdrawal/coverage). |
| Buyer / disposal gate | `livestockSaleGate` reads `disease`, `treatments`, `clinicalSick`; `lotFoodSafetyBlock` reads `quarantined`/assay on the lot. |
| Ledger / NAV settlement | `postLedgerEntry` balanced entries on every paid action; `computeNav` reads inventory, herd `valueCents`, and cash from the ledger. |

## Before / after state (source)

- `feed`: `feedReserveKg: 0 → >0`, `feedReserveValueCents` credited at catalog value; health recovers on non-starved ticks.
- `collect_eggs`: `productUnits: N → N - dozens*12`; `speciesDetail.lastEggCollectYearIndex/Day` stamped; `inventory` gains one lot; `CLEARED_FLOOR_EGG_STATE` written.
- `report_disease high_path_ai`: `disease` gains `{pathogen, severity 1, daysRemaining 30, quarantined: true, controlZoneMiles}`.
- `buy_livestock layer`: `head` increases up to 1 500, starter reserve added for `PURCHASE_STARTER_RESERVE_DAYS = 3`.

## Caveat

`manage_livestock action=collect` for eggs mutates `productUnits` and `inventory` without checking treatment withdrawal, while `perform_species_chore collect_eggs` returns `WITHDRAWAL_BLOCKED` — asymmetric but both write persisted state (F-06).

Evidence class: source-verified.
