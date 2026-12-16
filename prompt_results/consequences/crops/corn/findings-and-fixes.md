# Findings and fixes — corn

Ranked by the shared contract's severity (Critical / High / Medium / Low). Every finding is source-derived; nothing was runtime-probed.

## Resolved since prior audit

No prior audit was consulted, so this subsection is intentionally empty. Prior `prompt_results/` are historical only.

## F1 (High) — Unharvested corn writes no carry-over marker or horizon marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (line 689) lists only `pumpkin` and `dry_bean`; consumers `#unharvestedHistoryMarkers` (720) and `#unharvestedCarryoverFitnessFactor` (745); rollover snapshot in `src/farmbench/engine/scheduler/carry-over.ts` (`hasUnharvestedHistoryMarker`).
- Caller chain: harvest completion → `withFieldHistory`; year rollover → carry-over reads marker table. A corn planting row without a yield produces no marker, so the successor's fitness factor is exactly 1.
- Before/after: before, field history has a corn planting row with no yield; after rollover, `unharvestedHistoryMarkers()` returns `[]` and `unharvestedCarryoverFitnessFactor()` returns `1` (expected `<1` for a same-host successor per the documented design).
- Ledger/NAV: none directly; the standing crop also remains an unsold biological asset with no penalty.
- Exact fix: add `corn: 'unharvested_corn'` to `UNHARVESTED_HISTORY_MARKERS` (and the matching host-group handling), or intentionally document that only pumpkin/dry bean carry over and remove the horizon-marker expectation for corn.
- Negative regression: plant corn, never harvest, roll to year 2, plant corn again → assert fitness `<1` and a marker in field history.
- Positive regression: plant corn, harvest, roll over → assert no marker and fitness `1`.

## F2 (Medium) — Mature unharvested stand is not blocked or priced beyond the stand itself

- Where: `src/farmbench/tools/registry-work-order-planting.ts:793` (replant guard) and `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder` (`NOT_A_COVER`).
- Consequence: after the harvest window an unharvested mature corn stand can only be harvested; it has no standing-crop charge, no shatter settlement until harvest, and no marker (F1). The field status shows it, but there is no deadline alert for a missed harvest beyond the planting-window deadlines.
- Exact fix: publish a harvest-window deadline (`plantingWindowDeadlines`-style) with `harvest_field` as `enablingTool`, or document the intentional absence.
- Negative regression: miss Nov 10 on a mature corn field → expect an actionable deadline/alert before irreversible loss.
- Positive regression: harvest before the deadline → no alert remains.

## F3 (Low) — `corn_early` identity intentionally collapses into `corn` on two shared paths

- Where: `src/farmbench/engine/drying.ts#grainHandlingCropIdFor:421` and `src/farmbench/engine/yield.ts#waterStressCropIdFor:230`.
- Status: documented design ("management variant of corn"), and the distinct 195 bu/ac ceiling and 0.55 disease resistance live in `corn_early.json` and `src/farmbench/engine/varieties.ts:43-51`. No fix required; retain as a verified alias note so a future audit does not re-report it as an identity bug.
