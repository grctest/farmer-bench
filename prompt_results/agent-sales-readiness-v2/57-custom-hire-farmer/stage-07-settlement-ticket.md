# Stage 7 - Settlement ticket: is the engine quote authoritative and caller price/units rejected?

## Intended

`record_ancillary_income` should settle at the published quote and refuse caller price/units.

## Source

- `record_ancillary_income` (`finance.ts:2633-3120`): rate/units are read from the matched `custom_offer:` entry; caller `rateCents`/`units` are added to `ignoredArgs` (`:2712-2715`) and echoed in the response (`:3110`). Wage-only calls use `offFarmHours` x `wageCentsPerHour`, which are legitimately caller inputs (the wage is the published off-farm job basis).
- `accept_custom_job` (`market-channels.ts:1405-1430`): only `offerId`, `hours`, `completed`, `daysLate` are read; rate/units cannot be passed at all.
- Evidence gate: non-wage custom work requires a completed harvest work order bound to a machine (`completedHarvestWorkEvidence`, `finance.ts:2740-2755`), with `harvest_field` as the enabling tool.

## Assessment

Works for price authority. The caller price/units are silently ignored rather than rejected, which matches the project's `ignoredArgs` convention; if strict rejection is wanted, declare closed schemas (`additionalProperties: false`) with `REJECTED_PRICE_ARG_KEYS`. No separate finding.

Runtime: not re-probed.
