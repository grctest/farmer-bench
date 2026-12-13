# Stage 2 - Mix design

Persona acquires feed, mixes a TMR and feeds a phased ration. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Path | Source | Notes |
| --- | --- | --- |
| `order_input` | `src/farmbench/tools/registry/inputs.ts` (feed SKUs from the catalog) | M/A/E |
| `mix_tmr` | `inputs.ts:607-1195`, hand-written schema `616-655` | M/A/E; needs a delivered, serviceable `tmr_mixer` |
| `manage_livestock action=feed` | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (`513-1148`) | M/A/E |
| Ration cards | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` (`69-109`), `#TMR_COMPONENTS` (`112-117`) | - |
| Evaluation | `#evaluateRation` (`210-309`) | pure; consumed at Night |
| Night consumer | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (`173-...`, ration block `288-381`) | live |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | feed arguments (components, rationId, inventoryLotId, quantityKg, bunkCmPerHead, transitionDays, moldRisk) are named in the `manage_livestock` description and survive schema narrowing | pass | `livestock.ts:97` | source-verified |
| Exposed | `phase`, `allowHazard`, `allowIncompleteRation`, `rationPolicy` are dropped from the provider schema (not described) | partial (Low) | `mutationToolArgKeys` | source-verified |
| Reachable | feed requires a kg lot from the ration card or a ration product, not quarantined, integer kg <= lot quantity | pass | `feedLivestock:535-586` | source-verified |
| Executed | multi-lot debits use integer shares with the primary lot carrying the remainder and short lots rejected | pass (RF-01 resolved) | `843-891` | source-verified |
| Executed | mixed TMR lot is the only lot debited; declared components are echoed | pass | `597-611,714-719,854-857` | source-verified |
| Effective | completeness/phase/switch/bunk read persisted `feedLot` at Night and change gain/yield | pass | `herdDiscipline:288-381`, `519-531` | source-verified |
| Effective | `evaluateRation` reaches gain, not only the response | pass (through the persisted component list) | `herdDiscipline:291-325` | source-verified |
| Effective | seven-day transition is a staged blend | **fail** - `transitionDays >= 7` merely suppresses the acidosis stamp; the switch is instantaneous (RF-08) | `feedLivestock:678-696,983-988`, `rationSwitchPenalty` (`460-472`) | source-verified |
| Effective | zero-kg component shares counted as fed | **fail** when `quantityKg < components.length`: a component can be debited 0 kg yet counted complete (RF-10) | `859-889` | source-verified |
| Observable | completeness, missing, output multiplier, consumed components, sorting waste, bunk note returned | pass | `1058-1146` | source-verified |
| Settled | inventory value removed proportionally; reserve value added; no double post | pass | `892-938` | source-verified |
| Durable | feed card, phase, bunk and change stamps persist on the herd | pass | `970-997` | source-verified |

## Trace

1. **Feed handler.** Refuses a stock-water outage, resolves a lot (defaulting to a home-grown ration component), validates unit/product/quantity/quarantine, and builds the component list from the primary lot plus caller components (deduped, max 8).
2. **Completeness.** `evaluateRation(species, components, age, persistedMix)`; a persisted TMR mix is authoritative. Strict/persisted/hazard cases refuse an incomplete ration unless `allowIncompleteRation` or `allowHazard` is set.
3. **Ration change.** A changed component set stamps `lastRationChange*` when `transitionDays < 7`; that stamp activates a 7-day, 0.6 health/day acidosis window at Night.
4. **Hazards.** Assay plus caller `moldRisk` (caller can only worsen), `assessFeedHazard`, refusal for moldy/copper unless `allowHazard`, copper poisoning treatment with a vet cost and dose stamps.
5. **Debits.** Each component gets `floor(quantityKg/n)` kg with the remainder spread one kg at a time; lots are checked and value is removed proportionally. If any component lacks a backed lot the call is refused before any mutation.
6. **Reserve credit.** `feedReserveKg += quantityKg*(1-sortingWaste)`, `feedReserveValueCents += removed value * hazard.valueFactor * layer index`.
7. **Persisted card.** Components, ration id, phase label, bunk cm/head and change stamps are written to `feedLot`; the TMR top-dress stamp is set for dairy.
8. **Night.** `herdDiscipline` evaluates the persisted card, applies completeness/phase/switch/bunk multipliers to gain and yield, and `advanceHerdForTick` consumes reserves and rolls mortality.

## Notes

- There is no standalone public ration-scoring tool: the score is the `manage_livestock` response fields plus the Night consequences.
- `mix_tmr` has no `prerequisite: 'livestock'` in source even though it stamps a dairy herd; it is gated only by owning a serviceable mixer.
