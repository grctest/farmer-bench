# Findings and fixes - drought pasture failure

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Herd status uses a regime-only drought signal while settlement uses event-or-regime

- Evidence: `src/farmbench/engine/livestock.ts#createLivestockSystem` line 377 uses
  `droughtActiveForState(state, clock)` (event OR regime, `events.ts`), while the
  `get_herd_status` projection reads only the regime (prompt caveat, and the
  function is regime-only in its data source). A declared `drought` event in a
  non-drought regime is therefore settled as drought but displayed as normal.
- Impact: the agent under-prepares exactly when the engine charges drought demand and mortality.
- Fix: project the herd status drought from `droughtActiveForState` (or publish both `regimeDrought` and `eventDrought` and the resolved `drought`), and add a test that a drought event alone flips the readout.

## Medium

### M1. Water-shortfall notice omits the 1.5x drought need

- Evidence: `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` is applied in
  `livestock-tick-helpers.ts` line 335 and `care.ts` line 642, but the shortfall notice reports the raw shortfall (prompt caveat).
- Fix: include the effective per-head need and the multiplier in the notice data.

### M2. Two drought notions across systems

- Evidence: agronomy rain suppression uses `isEventActive('drought')` while livestock uses `droughtActiveForState` (see the rainfall audit M2).
- Fix: one `droughtNow` resolved per tick and shared.

## Low

### L1. Drought severity does not scale livestock demand

- Evidence: flat 1.5 multiplier.
- Fix: derive from `droughtSeverityForState` (already exists for water rights) with a bounded curve.

### L2. No proactive aid-document alert
- Evidence: `get_disaster_aid_status` lists documents but nothing pushes on declaration.
- Fix: raise an alert on drought onset naming `apply_grant` and the documents.

## Checked and working

- `droughtActiveForState` is the settlement predicate in the livestock system.
- The 1.5x water demand is applied in live sufficiency and care paths.
- Pasture regrowth collapses to 10% under drought.
- Reserve cover and mortality respond, and forage disaster aid is a real, eligible settlement path.
