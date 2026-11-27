# Stage 2 — Offer enumeration

The agent must be able to enumerate ancillary offers and invoke them repeatedly through the public tool surface.

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income` describes custom-work offers and off-farm wages.

## Source-verified

- `post_custom_offer` is registered at `tools/registry/finance.ts:1892` and writes `custom_offer:<id>:<rate>:<units>:<licence>` markers into `state.programsState.applications`; `record_ancillary_income` parses those markers at `:1972-2015`.
- Observation publishes enumerated offers in `customHire.offers` with `offerId`, `rateCents`, `units`, `licenceRequired` and `enablingTool: 'record_ancillary_income'` (`observe-views.ts:1093-1101`). Offers are limited by `SALES_SLICE_LIMIT` (`:1094`).
- Wage-only calls need no offer: `wageOnly = offerId === null && offFarmHours > 0 && wageCentsPerHour > 0` (`finance.ts:1957-1958`), so repeated calls are possible with only hours/wage inputs.
- Cap state is persisted in `state.extendedSystems.ancillary` (`incomeCents`, `capYearIndex`, `capDay`, `capPhase`, `recordedThisPhaseCents`, `finance.ts:2333-2342`), so repeated calls in a phase accumulate against the published caps.

## Verdict

**Functional.** Offers and wage-only work are both reachable and repeatable; the per-phase/per-season accumulators are real state.
