# Machinery auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/49-machinery-auction-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The auction tools (`get_auction_quote`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`) exist, but there is no auction board, hammer estimate panel, reserve guidance, hammer reveal or passed-lot card.

## What the prompt asks for

- An equipment auction as an event with uncertainty, not a fixed-price sale.
- A hammer estimate with factors: book value, condition, engine hours, age and market noise as an uncertainty band.
- A reserve with guidance and the relist cost of being too greedy.
- Determinism: the same seed and choices give the same hammer, so a retry is a lesson.
- Settlement to cash and removal from the shed.
- A passed lot handled explicitly: relist (fee again) or withdraw.
- A settlement ticket reconciling hammer minus commission.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Auction board with lots and dates | no | no | no | No board; tools are listed in `tool-index-dialog.tsx` / `PlayScreen.tsx` only |
| Hammer estimate with factors | partial | partial | no | `get_auction_quote` read tool; text in the inbox |
| Reserve guidance and pass risk | partial | partial | no | Reserve is a schema field on `list_machine_auction`; no guidance |
| Consign with listing fee | partial | partial | no | Specialist form plus dry-run preview |
| Hammer reveal | no | no | no | `settle_machine_auction` returns a result message |
| Passed-lot card and relist | partial | partial | no | `relist_machine_auction` exists as a raw tool; no card |
| Settlement ticket | no | no | no | `TurnResultView.results` (`protocol.ts:681`) has name/code/message only |

## Gaps

- No auction surface: the board, lot cards and dates have no place in the Guided Farm or Holdings.
- `get_auction_quote` returns prose; the estimate range, factor rows and bid ladder are never shown as a table.
- No reserve slider or guidance note; the player types a number with no sense of pass risk.
- No listing fee and relist fee shown before commitment, even though the engine charges them.
- The hammer reveal is a journal message, not a result card; there is no `PASSED` state with the top bid.
- The passed lot does not persist anywhere with its numbers, so the relist decision is blind.
- No settlement ticket and no visible machine removal from the shed.

## Proposed UX

- **Guided Farm, Market board > Equipment auction.** Auction cards when a sale is scheduled, with lot counts and dates; empty state points to direct sales in the shed.
- **Auction board.** Lot cards: machine, hours, condition, estimate range and a `Consign` action.
- **Consignment dialog.** Machine summary, hammer estimate with factor rows (book, condition, hours, age, market noise as an uncertainty band), reserve slider with guidance (`At this reserve, similar machines sold 7 of 10 times`), listing fee, relist fee and a pass-risk note.
- **Hammer reveal.** A lot card that flips to the result: sold price and buyer, or `PASSED` with a one-line cause (`Reserve $24,000 was above the top bid $22,500`). A `Skip` control is available.
- **Settlement ticket.** Hammer, commission, transport, net and the machine's removal from the shed.
- **Passed-lot card.** Reserve, top bid, relist cost, next auction date and `Relist at $22,000` / `Withdraw`.

Primary flow: auction card -> board -> machine -> estimate -> reserve -> consign -> reveal -> settle -> ticket, or passed -> relist/withdraw.

## Data and server needs

- Return `get_auction_quote` as structured data: estimate low/high/most-likely, factor rows, bid ladder and fees.
- Add an `equipmentAuctions` projection to `TurnContext`: scheduled auctions, lot cards, listing state per machine, reserve, top bid and fees.
- Expose per-machine book value, condition and hours from the machinery projection (the `sales.assetSales.machines` slice already has quote and book).
- Extend `TurnResultView` with an auction receipt (hammer, commission, transport, net, sold/passed) or persist it in the inbox.
- Use the dry-run preview for consignment; if the auction tools do not accept dry run, that is a preview gap.

## Accessibility

- Keyboard path from the auction board to consignment and results.
- The estimate is a range with text (`$20,000-$25,000, most likely $22,500`); factors are a table.
- Results state `sold` or `passed` in words.
- Prices are tabular with units.
- The reveal can be skipped; reduced motion removes the hammer animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A machine can be consigned, reserved and settled without a tool name.
- [ ] The hammer estimate explains its factors and shows uncertainty.
- [ ] A passed lot keeps the machine and charges the relist fee only when relisted.
- [ ] The same seed and choices produce the same hammer on retry.
- [ ] The settlement ticket reconciles to hammer minus commission.
- [ ] A bound machine is blocked or warned before consignment.

## Core dependencies (out of scope)

- Hammer formation from book, condition, hours, age and seeded noise is engine logic; the UI shows an estimate range.
- Commission, listing and relist fees are catalog/engine values.
- Work-order binding comes from the machinery system.
- Auction scheduling and buyer demand come from the market calendar.
