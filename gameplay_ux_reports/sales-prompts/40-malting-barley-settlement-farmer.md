# Malting barley settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/40-malting-barley-settlement-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Malting guidance, sampling, drying and contract settlement exist as engine tools, but no quality bands, two-price comparison or claim gate is rendered; a barley lot is just an inventory row.

## What the prompt asks for

- Protein, moisture and germination shown as aimable bands, not hidden numbers.
- A visible link from nitrogen rate, timing and harvest moisture to those specs.
- Malting contract price and feed fallback side by side with the premium or discount.
- A readable claim gate: claimable, not sampled, out of spec, contract full, window closed.
- Drying to the moisture band with its cost shown before commitment.
- A settlement preview and ticket stating which spec decided the price.
- A rejected claim that leaves the lot sellable at feed and explains the next action.
- Rotation memory shown as a note on the quality report.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See spec bands for a barley lot | partial | partial | no | `get_quality_schedule` and `get_malting_n_guidance` are read-only specialist tools; text lands in `journal-panel.tsx` inbox |
| See how N/timing/moisture move specs | no | partial | no | Guidance is prose only; no forecast band is projected into `TurnContext` |
| Dry barley to a target moisture | partial | partial | no | `process_harvest_lot` specialist form from `action-catalog.ts:624`; postharvest line is a raw tool |
| Sample the lot | partial | partial | no | `sample_lot` specialist form in `action-dialog.tsx` |
| Compare malting vs feed price | no | no | no | Only `get_spot_quote` is reachable; no malting quote is projected |
| Claim status and reason | partial | partial | no | Claim is resolved by contract settlement; the reason appears only as a result message |
| Settlement ticket reconciling to preview | no | no | no | `TurnResultView.results` (`protocol.ts:681`) carries name/code/message only |

## Gaps

- No quality report. The three specs exist only as read-tool prose in the inbox; there is no band, marker or cause note in any screen.
- `context.inventory` aggregates lots by product in `observation.ts:113`, dropping lot id and quality. The engine's `sales.saleableLots` already carries `proteinPct`, `moisturePct`, grade and the spot quote, but nothing renders it.
- The malting contract price is absent from `TurnContext`; the player can see a feed-side spot quote but never the premium it is compared against.
- The claim gate is only discoverable after submission through a code such as `VALIDATION_ERROR` or a downgrade message; there is no pre-claim status chip or enabling action.
- Drying is a generic postharvest operation with no target-moisture guidance, cost estimate or "will this bring the lot into band" preview.
- `suggestions.ts:24` has no barley-aware suggestion; rotation memory is never shown.
- No settlement ticket: the ticket numbers are not persisted anywhere the UI can read.

## Proposed UX

- **Market board > Malting contract.** A contract card with malting price, feed price, premium per bushel, window countdown, specs and a `Your barley qualifies` badge. An empty state says contracts open after planting and feed value is always available.
- **Barley lot card.** In Holdings / inventory, each barley lot shows quantity, unit, grade chip and three small spec chips with `in band`, `above` or `below`.
- **Quality report sheet.** Three horizontal bands with a lot marker: protein (target band), moisture (max), germination (min). Each row carries a one-line `what moves this` hint and a cause note such as `High nitrogen 140 lb/ac pushed protein to 13.1%`. A footer note shows rotation memory when present.
- **Claim panel.** A status chip (Claimable / Not sampled / Out of spec / Contract full / Window closed), the gate reason and one enabling button (`Request sample`, `Dry barley`, `Sell as feed`).
- **Settlement preview.** Two columns, malting and feed, each with quantity, price, premium or discount and net; the difference is highlighted and summarized in one sentence.
- **Ticket.** After confirmation the inbox shows the basis, the spec results that decided it and a link back to the quality report.

Primary flow: Market -> Malting contract -> read specs and both prices -> open barley lot -> quality report -> sample or dry -> claim panel -> settlement preview -> confirm -> ticket.

## Data and server needs

- Render `observation.sales.saleableLots` (already built in `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`) by adding a typed `sales` field to `TurnContext` (`protocol.ts:647`) and projecting it in `observation.ts:203`.
- Add a `malting` projection with contract terms, premium ceiling, feed fallback, claim status and rotation note, or return `get_quality_schedule` and `get_malting_n_guidance` as structured data rather than inbox text.
- Add per-lot rows (id, product, quantity, unit, grade, quality, expiry) to `TurnContext.inventory`; the current aggregate at `observation.ts:113` cannot back a lot screen.
- Extend `TurnResultView` with structured `details`/`receipt` per result, or capture market-mutation results in the inbox like informational results (`manager.ts:828`), so the ticket can reconcile.
- Expose postharvest line capacity, target moisture and drying cost for the dry preview; reuse the dry-run `preview` route (`manager.ts:669`).

## Accessibility

- Bands use text and pattern (`in band`, `above`, `below`), never color alone.
- Every number carries a unit; protein and moisture show `%`, germination shows `%`, prices show `¢/bu` and a dollar total with tabular figures.
- The two-price comparison is a table with a text summary line.
- Keyboard path from the lot to the quality report, claim and preview; dialogs trap focus.
- Reduced motion disables the band-fill animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see protein, moisture and germination for a barley lot and understand which band each is in.
- [ ] Malting and feed prices are shown together before claiming or selling.
- [ ] An out-of-spec claim explains the failed spec and leaves the feed sale one click away.
- [ ] The ticket reconciles to the preview and states the spec result that decided the price.
- [ ] Rotation memory appears as a note, not a hidden modifier.

## Core dependencies (out of scope)

- Exact protein/moisture/germination bands, the malting premium and feed discount are catalog and engine values; the UI displays them.
- Nitrogen-to-protein and rotation-memory models are engine calibration; the UI only shows reported effects.
- Lab sampling turnaround and drying physics are engine rules.
- Maltster quotas and buyer-specific specs depend on the contract model; the UX assumes published terms.
