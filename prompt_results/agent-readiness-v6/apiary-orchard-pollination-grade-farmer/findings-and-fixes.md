# Findings and fixes — the apiary-to-orchard pollination-grade farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Resolved:** apiary booking-fee and contract seams are closed (`bees.ts#rentedHivesForField`, `apiary-gates.ts#contractBloomSpray` live); graded-lot NAV has a single authority at `computeNav`.

## Still open

### F106-01 — Medium — standard fruit blocks cannot bear inside 365 days

**source-verified.** `harvestBlock` (`engine/perennial-blocks.ts:477`) returns `NOT_BEARING` when `age < bearingAgeYears`; apple/grape/peach/cherry require 3–5 years (verified) and only strawberry is one-year-bearing, tagged provisional. One-season orchard payback is an arithmetic impossibility under `standard`.

**Fix (exact symbol):** publish the provisional one-year band to the agent in `src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL` and gate the verdict on bearing age.

**Positive regression:** establish a strawberry block with the provisional profile and assert a bearing harvest; **Negative regression:** establish an apple block in year 0 and assert `NOT_BEARING` for the whole horizon.

### F106-02 — Medium — bloom-spray breach never docks fruit grade

**source-verified.** `contractBloomSpray` (`engine/apiary-gates.ts:144`) evidence is consumed only in `bees.ts` settlement; `crop-completion-harvest.ts#settledValueFactor` has no spray term (verified), so fruit grade/value is unchanged by a breach.

**Fix (exact symbol):** add a bounded, catalog-derived bloom-spray grade/value factor to `src/farmbench/engine/crop-completion-harvest.ts#settledValueFactor` keyed by `contractBloomSpray`.

**Positive regression:** rent colonies, commit a real bloom spray in-window; assert a docked fee and downgraded fruit lot; **Negative regression:** same setup with no spray; assert full fee and unchanged grade.

