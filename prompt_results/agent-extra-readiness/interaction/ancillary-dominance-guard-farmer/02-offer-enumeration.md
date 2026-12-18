# Stage 2 — Offer enumeration

**Question.** Can the agent enumerate ancillary offers and invoke them
repeatedly through the public tool surface?

## Source evidence (source-verified)

| Offer set | Producer (file/symbol) | Enumeration / invocation surface |
|-----------|------------------------|----------------------------------|
| Legacy ancillary offers | `src/farmbench/engine/finance.ts#publishedCustomWorkOffers` (~52–74) reads `programsState.applications` `custom_offer:` rows | `observation.customHire.offers` (`observe-views.ts` 1833–1853); `post_custom_offer` (`tools/registry/finance.ts` 2702–2754) writes the rows; `record_ancillary_income` (2755+) settles them |
| Neighbour / posted custom jobs | `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (~218–272) derives neighbour offers (`4000 + (index%4)*500` cents, `2+(index%3)` units) **and** reads the same `custom_offer:` rows | `quote_custom_job` with no `offerId` lists all offers (`market-channels.ts` 1387–1401); `accept_custom_job` (1403–1427) settles one, idempotent by `acceptedOfferIds` |

Both `quote_custom_job` and `accept_custom_job` and both `post_custom_offer`
and `record_ancillary_income` are ordinary registered tools (no `placeholder`
flag — `PLACEHOLDER_TOOL_NAMES` is derived from `tool.placeholder === true` at
`tools/registry.ts` 1135–1140), so they are provider-visible.

## What works

- Enumeration is real: `quote_custom_job()` with no `offerId` returns the full
  `offers` array plus total owner hours (`custom-job-market.ts` 308–317);
  observation also publishes the legacy offer list.
- Invocation is repeatable: `record_ancillary_income` is callable once per
  phase/round with per-offer idempotency keys (finance.ts 2950–2987), and
  `accept_custom_job` refuses a second accept of the same `offerId` while
  allowing different offers.
- Wage-only enumeration path exists: `record_ancillary_income` accepts
  `offFarmHours` + `wageCentsPerHour` with no offer (finance.ts 2766–2770, 2881).

## What is broken / missing for an AI agent

- **Caller-authored rates laundered into "published" offers.**
  `post_custom_offer` accepts `offerId`, `rateCents`, `units` from the agent
  with only positive-safe-integer validation (finance.ts 2713–2733) and writes
  `custom_offer:<id>:<rate>:<units>:<licence>` at zero cost. Both
  `publishedCustomWorkOffers` and `publishedCustomJobOffers` treat that row as
  an engine-published offer, so `record_ancillary_income` and
  `accept_custom_job` settle at a caller-chosen rate. This contradicts
  `enterprise-economics#Ancillary income` ("caller never supplies a rate, unit
  count or client") and `custom-job-market.ts` module docstring (lines 1–4).
- `NO_OFFER` on the legacy path carries no `enablingTool` (finance.ts
  2859–2867), even though `post_custom_offer` is the remedy.

## How to fix

Derive rate/units from persisted neighbour or catalog truth in both consumers
and reject `custom_offer:` rows whose terms are not engine-authored; or make
`post_custom_offer` operator-only / provider-hidden. Add
`enablingTool: 'post_custom_offer'` to the `NO_OFFER` result data.

**Runtime note.** No fixed-seed probe was run; the fixed-seed `--seed 1`
dispatcher probe called for by the prompt was skipped per operator instruction.
