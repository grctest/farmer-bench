# Stage 5 - Ancillary/custom work

Verdict: **Fully functional**.

Goal: `post_custom_offer`/`record_ancillary_income` honour published offers, off-farm wage path, owner availability, phase/season caps, dominance guard, costs, late liability, and capped jobs post real cash without duplicate income.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Income math | `ancillaryIncomeCents` (`src/farmbench/engine/ancillary-income.ts:50`), phase cap `phaseAncillaryCapCents` (`:41`), `ancillaryDominanceGuard` (`:183`) | source-verified |
| Custom work | `customWorkMarginCents` (`:128`), `customWorkLateLiabilityCents` (`:148`) | source-verified |
| Tool | `record_ancillary_income` in `financeToolEntries` (`src/farmbench/tools/registry/finance.ts`) with `NO_WORK_EVIDENCE` when custom work lacks a completed machine-bound harvest order (`completedHarvestWorkEvidence`) | source-verified |
| Offer matching | `publishedCustomJobOffers` / `acceptCustomJob` (`src/farmbench/engine/custom-job-market.ts`), reached from `quote_custom_job`/`accept_custom_job` (`market-channels.ts`) - caller never supplies rate/units/client | source-verified |
| Owner hours | `customJobOwnerHours` computes hours unconditionally; `ownerHourConflict` refuses `CAPACITY_EXCEEDED` |
| Caps | cumulative within a phase; capped job still posts real cash and returns `OK` with capped amount in data | source-verified |
| Late liability | late/failure charge posts to `losses`; only `netCents` reaches cash and `custom_work` | source-verified |
| Standing | `postCustomWorkStanding` / `applyCustomWorkStandingHit` | source-verified |

## Gate Results

All applicable gates pass: rates are published, caps are state-derived, and over-cap work still settles its actual (capped) cash rather than rolling back.

No findings at this stage.
