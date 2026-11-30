# Findings and fixes — laying hen (`layer`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## L-F2 — MEDIUM — Observation daily-output row is catalogue-derived

**Finding.** `observe-alerts.ts:2311` sets `dailyOutput: enterpriseDailyOutput(herd.speciesId, herd.head)`, a catalogue constant (`livestock-depth.ts:428`), while live egg accrual comes from `livestock-tick-helpers.ts#productUnitsPerHead` and is booked by `species-husbandry.ts#SPECIES_CHORES.collect_eggs`. The live `poultryFlockObservation` row is separate.

**Fix.** In `observe-alerts.ts:2311`, publish `uncollectedEggs`, `layMultiplier` from `poultry.ts#layerProductionFactor`, and the enabling `perform_species_chore action=collect_eggs` id; retain `enterpriseDailyOutput` as a labelled catalogue reference.

**Positive regression.** Observed eggs equal nightly accrual. **Negative regression.** A molt suppresses both accrual and the published figure.

## L-F3 — LOW — Market-weight drift between prompt and shipped curve

**Finding.** Prompt §3.6 states a 0.04 kg birth to 1.8 kg market at 126 days; `livestock-growth.ts#SPECIES_GROWTH_CURVES.layer:127-128` sets both `marketWeightKg` and `matureWeightKg` to `2`. The 540-day calibrated horizon is a separate curve.

**Fix.** Correct the prompt figure to 2.0 kg (doc-only; do not change the engine or regenerate goldens).

**Positive regression.** `weightAtAgeKg('layer',126) === 2`. **Negative regression.** A contract asserting 1.8 is flagged as doc drift.

## L-F4 — LOW — `survivorsAfterDays` remains an advisory re-export

**Finding.** `calibrated-livestock.ts#survivorsAfterDays:125` has no live caller; its only other occurrence is the re-export at `livestock.ts:8`. Mortality settlement is `livestock-tick-helpers.ts#settleMortality`.

**Fix.** Keep advisory or add a cohort-readout caller; never credit deaths from the projection.

**Positive regression.** A readout shows expected survivors. **Negative regression.** No inventory mutation from the projection.

## Resolved since the prior audit

- **L-F1 (HPAI operator-ordered; no natural draw) — RESOLVED:** `livestock-disease.ts:226-255` adds a natural poultry HPAI draw gated by `poultryHpaiDrawEnabled`; `livestock-tick.ts:927` enables it for the `realism_v1` ruleset, leaving `standard` unchanged. Control zone and indemnity remain in `livestock-reportable.ts:229-240` after a draw or `report_disease`.
- **L-F5 (no days-to-molt field) — RESOLVED:** `poultry.ts#poultryFlockObservation:701` is called live by `observe-alerts.ts:2315-2326` and publishes `photoperiodHours`, `daysToMolt` and molt recovery with an enabling action.
- **Stale "no egg-collection routine" — RESOLVED:** `species-husbandry.ts#SPECIES_CHORES.collect_eggs` with a once-per-phase guard.
- **Stale "starter_head has no live consumer" — RESOLVED:** Provider-visible livestock guide publishes the starter convention.

## Verified as current (not findings)

1,500 head caps, 1.12 range premium, `evaluateRation`/`rationSwitchPenalty`, withdrawal sale gate, `cullClassForHerd` spent-hen rule, 21-day hatchery seam, forced molt, ledger/NAV/invariants all live at source.
