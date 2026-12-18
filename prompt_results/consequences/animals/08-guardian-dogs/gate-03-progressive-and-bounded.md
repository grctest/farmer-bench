# Gate 3 - Progressive and bounded

**Verdict: Partially functional.**

The decay curves are explicit and clamped. One retention cap silently turns into permanent
immunity, which is a bounded-record failure rather than a bound.

## Trace tuple

- **Tool/schema**: `perform_species_chore`, `manage_predation`, `manage_livestock`.
- **Availability**: phase `M/A/E`; livestock domain active with any herd.
- **Handler**: `registry/species-husbandry.ts#speciesHusbandryToolEntries`,
  `registry/predation.ts#predationToolEntries`.
- **Engine**: `species-husbandry.ts#guardianWalkReduction`, `#advanceSpeciesChoresNight`,
  `#advanceHerdIncidentsNight`; `predation.ts#predationRisk`, `#assignedGuardianReduction`,
  `#controlEfficacy`, `#advancePredationNight`.
- **Scheduler/Night caller**: `labor-system.ts#runNightDomainPasses`.
- **Persisted state**: walk stamps, health, bedding/pest counters, predation events, incident
  severity/history, mortality debt.
- **Observation/alert**: `predationRiskView` (nightly risk pct, band, guardian efficacy,
  protection before/after), `predationAlerts`, `speciesChoreAlerts`, welfare band.
- **Recovery**: walk/water/repair/care/controls/hygiene.
- **Buyer/disposal gate**: gate 8.
- **Ledger/NAV**: per-step costs; NAV through head/health/value.
- **Evidence class**: source-verified.

## Published curves and clamps

| Path | Formula (source) | Clamp |
|---|---|---|
| Guardian efficacy | `guardianWalkReduction`: `round(0.55 * freshness * headFactor * healthFactor * 1000)/1000`; `freshness = max(0,1-ageDays/30)`; `headFactor = min(1,head)`; `healthFactor = clamp((healthPct-40)/30,0,1)` | ceiling 0.55; zero at 30 stale days, head 0, health <=40, unsecured/unshaded yard, or water flag/freshness false |
| Water freshness | water care age `<= 2` days **and** `waterReserveL > 0` | exact 2-day window (`GUARDIAN_WATER_FRESH_DAYS`) |
| Combined dogs | `assignedGuardianReduction`: `reduction = 1-(1-reduction)(1-contribution)` over at most `MAX_GUARDIAN_HERDS = 4` | [0,1], rounded 3 decimals; 4 perfect dogs = 0.959 |
| Control decay | `controlEfficacy`: `efficacy * condition/100 * max(0.3, 1-age/730)` | floor 0.3 at 730+ days |
| Nightly risk | `predationRisk`: `max over predators(killP*season*(0.7+draw*0.6))` then `* (1-reduction) * carcasses * attractant * hygiene` | probability capped 0.2; attractant `1+min(0.5,carcasses*0.1)`; hygiene `1+max(0,90-bedding)/200` |
| Disposal factors | render 0.85/0.75, compost 0.9/0.85, bury 1/1 (predation/disease) | fixed table |
| Bedding / pests | `advancePredationNight`: bedding `max(40, bedding-1.5)`; pest `min(8, pest + 1 if draw<0.3)` | floors/caps explicit |
| Herd incident | `applyHerdIncidentTick`: health 0.2/point, condition 0.01, feed 0.5 kg, grade share `min(0.5,sev/200)`, residual 25%/night | severity 0..100; history cap 8 |
| Mortality | `settleMortality`: debt accumulator clamped `[-0.999,0.999]`, integer head loss | never negative loss |

## Progression and no-free-reset checks

- Skipping the walk decays efficacy linearly to zero over 30 days; a later walk restarts freshness
  but does not restore health or yard. **Met.**
- A bad yard fails closed immediately (0 efficacy) and also lowers welfare via `herdWelfare`
  (`inadequate guard yard`, care score -5 max). **Met** (welfare effect is small).
- Injury/illness below the 40% health floor removes protection. **Met** (`healthFactor`).
- Control efficacy decays with age, never resets on a new install (each control keeps its own
  install date). **Met.**
- Yard repair restores siting but not walk freshness; a fit, freshly walked dog still needed.
  **Met.**
- Repeated walks in later phases keep paying 800 c with no additional freshness benefit.
  **Bounded but wasteful** (`GD-PER-PHASE-REPEAT`).
- Predation events: at most one event per herd per Night, at most one head lost per event.
  **Met** - but see below.

## Defect: event cap becomes permanent immunity

`src/farmbench/engine/predation.ts#advancePredationNight`:

```
if (current.events.length >= MAX_PREDATION_EVENTS) {
  continue;
}
```

`MAX_PREDATION_EVENTS` is 24 and `events` is never pruned or sliced. Once a herd accumulates 24
events it stops taking the Night draw permanently, so predation, injury and the dog's own
exposure all silently end while the recorded history still looks like pressure. The cap is a
retention bound doing settlement work. Fix and regressions in `findings-and-fixes.md`
(`GD-EVENT-CAP-IMMUNITY`).

## Evidence

Source-verified: `species-husbandry.ts` lines 58-61, 602-643; `predation.ts` lines 87-125,
352-439, 880-1050; `species-husbandry.ts` lines 1376-1397; `livestock-tick-helpers.ts#settleMortality`.
Committed-artifact: `lat.md/livestock-systems.md#Predation and barn hygiene` publishes the same
0.55/30-day/40% figures and the 24-event cap.
