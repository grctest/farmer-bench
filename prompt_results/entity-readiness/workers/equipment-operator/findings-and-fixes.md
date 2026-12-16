# Findings and fixes - equipment operator

## OPE-A1 - Catalog wage band is keyed `machinery`, not `operator` (Low)

- Evidence: `src/farmbench/catalog/data/labour/labour.json` has one `machinery` band 1800-3200; the role string is `operator` (`src/farmbench/tools/registry/labor.ts:342`). Resolution is by skill (`labor.ts:434-480`), so the mismatch is naming-only, but catalog search by role returns nothing.
- Fix: add a `role` or alias field mapping `operator` → `machinery` band in the labour catalog/schema.
- Positive regression: hiring with `role: 'operator'` resolves the machinery band.
- Negative regression: an unknown role still returns `VALIDATION_ERROR` with `validRoles`.

## OPE-A2 - Two shift-cap authorities (Medium)

- Evidence: `workerAvailable` checks only the requested hours against `shiftHours * 1.5` (`src/farmbench/engine/labor.ts:491-502`), while the accumulated day is checked separately by `withinOperatorDailyShiftCap` (`:548-581`). Callers that check only the first can overbook a day across orders; `hl` the daily seam is a separate persisted field.
- Fix: make `workerAvailable` delegate to the daily seam (or document one as the sole cap authority and have the other call it).
- Positive regression: two 8 h orders on one day for an 8 h-shift operator: the second is refused.
- Negative regression: a single 10 h order is allowed and overtime is priced once.

## OPE-A3 - Injury roll is private to the Night pass (Low)

- Evidence: `rollInjury` is a non-exported function (`src/farmbench/engine/labor-system.ts:245`).
- Fix: publish an injury-risk readout on the labour status so the operator's risk is observable before assignment.
- Positive regression: status shows nonzero risk for a fatigued operator.
- Negative regression: no caller can inject an injury.

## OPE-A4 - Surged hiring cost is hidden from the ask

- Evidence: `hireSurgeMultiplier` and `hiringCostCents` adjust the hire cost inside the handler; the observation publishes the market ask but not the surge factor (`src/farmbench/engine/labour-management.ts`; `lat.md/machinery-labor.md`).
- Fix: include `surgeMultiplier` in `get_hire_market` output.
- Positive regression: peak-phase hire shows the multiplier and final cost.
- Negative regression: off-peak hire shows 1.0.
