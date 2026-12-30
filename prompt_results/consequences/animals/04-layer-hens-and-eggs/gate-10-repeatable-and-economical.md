# Gate 10 — Repeatable and economical

Verdict: **Partially functional** (source-verified).

A second lay cycle/year reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `manage_poultry` (register/set_eggs/place/light/molt/status), `perform_species_chore`, `manage_livestock`, `sell_product`, `buy_livestock`. |
| Registration / availability predicate | Livestock domain present; `poultryCycle` for the lifecycle; `speciesDetail` for chores. |
| Handler | `advanceLayerProgramNight` (rearing→laying, molt recovery), `registerPoultryCycle` (backdated seed), `advanceHatcheryNight`, `setIncubatorEggs`, `placeChicks`. |
| Engine mutation | `layerAgeFactor` ramps `0.85` to `1.0` over 150 mature days then declines to `0.6`; `layerLayMultiplier` multiplies light × shell × age; `advanceLayerProgramNight` rears pullets to laying after `PULLET_REARING_DAYS 126`. |
| Scheduler / Night caller | `runNightDomainPasses` each night; no year-conditional branch. |
| Persisted state | `poultryCycle.batches[].{phase, placementYearIndex/Day, ageOffsetDays, photoperiodHours, shellQualityPct, moltYearIndex/Day}`, `moltCount`, `floorEgg*`, `productUnits`, lot `storageQuality`. |
| Observation / alert | `poultryAlerts` (`poultry:shell`, `poultry:light`, `poultry:molt`, `poultry:housing`), `poultryNextActions`, `speciesChoreAlerts`. |
| Recovery action | `manage_poultry action=light` (free, 8–18 h), `action=molt` (2 500 c; 45-day recovery), `manage_litter`/`check_brooder`, `collect_eggs`. |
| Buyer / disposal gate | Same as Gate 8. |
| Ledger / NAV settlement | Molt charge, chore costs, sale revenue, disposal loss; `computeNav` reads persisted state. |

## Repeatability evidence

- `registerPoultryCycle` backdates a seeded laying batch by `PULLET_REARING_DAYS` and carries `ageOffsetDays` to survive an early-year clamp, so opting in does not suppress eggs for 126 days.
- `advanceLayerProgramNight` moves a mature rearing batch to `laying`; `advanceHatcheryNight` resolves a seeded hatch on the `hatchery` stream after `INCUBATION_DAYS 21`; `placeChicks` is bounded by `checkHousingCapacity`.
- `compactPoultryBatches` folds terminal batches so the 12-batch cap does not permanently lock the hatchery.
- `harden` guards: a 13th simultaneous pipeline batch is refused; `startForcedMolt` refuses an ambiguous multi-batch herd and a `moltDay`-set batch.

## Economical seams

- No modeled egg cold-chain write-off path; the main support cost is feed (catalog value), labor chores (700/900/1 400 c) and the molt charge (2 500 c).
- `collect_eggs` loses the inventory ledger entry (F-02), so the ledger's `inventory`/`livestock_sales` cannot reconcile across a second cycle.
- `collect_eggs` alert dead-ends without `manage_poultry action=register` (F-07).

Evidence class: source-verified.
