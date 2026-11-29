# Findings and fixes — apiary-to-orchard pollination-grade farmer

Fully re-derived from current source at HEAD `b170eff` on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F106-01 | Medium | 3/5 | A standard fruit block cannot bear inside the 365-day audit horizon. `harvestBlock` returns `NOT_BEARING` when `age < bearingAgeYears`, and apple/grape/peach/cherry require 3–5 years; only strawberry is one-year-bearing and is explicitly tagged provisional/unverified, so a one-season orchard-payback claim is an arithmetic impossibility (or rests on an undisclosed-to-player provisional band). | `src/farmbench/engine/perennial-blocks.ts#harvestBlock:462,477`; `#PERENNIAL_PROFILES:95-140`; `#FAST_BEARING_PERENNIAL_PROVISIONAL:125-136` | Publish the provisional one-year band to the agent (as a disclosed estimate) and gate any orchard strategy verdict on bearing age, or add a verified multi-year horizon for bearing profiles. | Establish a strawberry block with the provisional profile; assert a bearing harvest with the published 80%-style provisional band. | Establish an apple block in year 0; assert `NOT_BEARING` and no fruit lot for the whole horizon. |
| F106-02 | Medium | 4 | A bloom-spray breach during the rental window docks the apiary fee and colony health but never enters fruit grading. `contractBloomSpray` evidence is consumed only in `bees.ts` settlement; `crop-completion-harvest.ts#settledValueFactor` has no spray term, so the fruit grade/value is unchanged by a breach. | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray:144`; `bees.ts:1504-1547`; `crop-completion-harvest.ts:1037-1048` | Add a bounded, catalog-derived bloom-spray grade/value factor to the harvest value chain, keyed by `contractBloomSpray` evidence for the field, with a disclosed enabling tool. | Rent colonies, commit a real bloom spray in-window; assert both a docked apiary fee and a downgraded fruit lot. | Same setup with no spray order applied; assert full fee and unchanged grade. |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Apiary booking-fee and contract seams closed (`lat.md/remediation-state.md`); `bees.ts#rentedHivesForField` and `apiary-gates.ts#contractBloomSpray` live (source-verified).
- Graded-lot NAV single-authority (`scoring.ts#computeNav`, source-verified).

## Checked non-findings (no grounded defect)

- `rentedHivesForField` derives credit from seams and contracts, never a caller hive count (`bees.ts:694-719`).
- `canonicalPollinationFactor` feeds `harvestPollination` once into the settled value (`crop-completion-harvest.ts:1004,1047`).
- `contractBloomSpray` ignores caller labels and reads applied work orders (`apiary-gates.ts:153-174`).
