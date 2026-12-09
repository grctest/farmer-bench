# Custom hire services - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/57-custom-hire-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Offer publishing, quoting, accepting jobs and settling income exist as tools, but there is no Custom hire card, offer publisher, job board, margin breakdown, phase-cap meter or standing card.

## What the prompt asks for

- A service business loop: publish offers, book jobs, finish them, settle income.
- Margin per job: rate, machine cost, fuel, labour and what is left.
- Phase caps enforced visibly, explained when they bind.
- Lateness and standing as real costs.
- Settlement tied to a published offer, never a typed amount.
- A job board with dates, acres, distance and terms.
- A settlement ticket and a standing card with causes.
- Cancellation penalty shown before confirmation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Custom hire card with local demand | no | partial | no | No Services surface; tools live in `tool-index-dialog.tsx` / `PlayScreen.tsx` |
| Publish an offer | partial | partial | no | `post_custom_offer` specialist form |
| Job board with margin estimates | partial | partial | no | `quote_custom_job` read tool; text in the inbox |
| Book a job with capacity check | partial | partial | no | `accept_custom_job` specialist form; no capacity display |
| Phase cap meter | no | no | no | The cap is only enforced by a refusal |
| Settlement ticket and standing change | no | no | no | Result message only; standing requires a separate read |
| Cancel penalty preview | no | no | no | No cancel action is surfaced |

## Gaps

- No custom-hire surface in the Guided Farm; only generic specialist forms.
- Offers are not listed with rate, units, window and licence; the player types ids.
- The job board is prose from `quote_custom_job`, with no margin estimate per card.
- Phase cap remaining is not shown before accepting, so the cap binds only on failure.
- Settlement is a separate `record_ancillary_income` call whose relation to the offer is not shown; no ticket.
- Standing and its causes are not displayed.
- No cancellation flow or penalty preview.
- `sales.customHire` already carries offers, buyer standing and cap remaining in the engine observation, but nothing renders it.

## Proposed UX

- **Guided Farm, Services > Custom hire.** A card with local demand (`2 neighbours need combining`), your open offers and a `Publish offer` action.
- **Offer publisher.** Service picker, rate per acre/hour, availability window, licence status and a `what neighbours pay` hint.
- **Job board.** Cards with farmer name, service, acres, date, distance, rate and a margin estimate; filters by service and radius.
- **Job detail.** Field map, machine and crew, deadline countdown, margin table (rate, fuel, labour, wear, net) and `Accept job` / `Cancel` actions. The phase-cap meter (`This phase: $4,200 of $6,000 settled`) sits above the accept button with a reset note.
- **Settlement ticket.** Job, acres, rate, gross, costs, net and standing change.
- **Standing card.** Current standing, trend and reasons (`Completed 3 jobs on time`, `1 job late by 2 days`).
- **Cancel preview.** Shows the penalty before confirmation.

Primary flow: Services -> Custom hire -> publish -> job board -> job detail -> accept -> do the work -> settle -> ticket and standing.

## Data and server needs

- Render `sales.customHire` (`offers`, `buyerStanding`, `capCents`) from `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`; add a typed `sales` field to `TurnContext` (`protocol.ts:647`).
- Return `quote_custom_job` as structured data: offer id, rate, units, deadline, licence, distance, margin estimate.
- Add a `customHire` projection for open offers, accepted jobs, capacity conflicts, phase-cap used/remaining and standing changes.
- Expose machine and crew availability from the machinery and labour projections for the capacity check.
- Extend `TurnResultView` with a settlement receipt (acres, rate, gross, costs, net, standing delta) or persist it in the inbox.
- Cancellation penalty terms need an engine projection; if the engine has no penalty, the UI must say so rather than invent one.

## Accessibility

- Keyboard path from the Services card to the board and job detail.
- The phase-cap meter has a numeric label; standing changes are text with an icon.
- Margins are a table with a total, not only a chart.
- Money and acreage are tabular with units.
- Reduced motion removes the field-progress animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An offer can be published, a job booked and income settled without a tool name.
- [ ] Settlement is tied to a published offer; no arbitrary amount can be typed.
- [ ] The margin breakdown is visible before accepting a job.
- [ ] Phase caps are enforced and explained when they bind.
- [ ] A late job debits cash or standing and explains both effects.
- [ ] Cancelling shows the penalty before confirmation.

## Core dependencies (out of scope)

- Custom-work rates, margin formulas, phase caps and late-liability amounts are engine values.
- Standing and dominance-guard rules come from the community/reputation system.
- Machine capacity and crew availability come from the machinery/labour systems.
- The offer and booking lifecycle is engine state; the UI renders it.
