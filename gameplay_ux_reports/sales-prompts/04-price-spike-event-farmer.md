# Price spike event - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/04-price-spike-event-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine rolls a seeded, bounded price spike that bumps the evening close and publishes start/end notices, and the Market desk lists active events with severity, days left and a spike multiplier, but nothing shows the pre-spike close, the affected lots, a duration expectation, a spike line in the ticket or any post-event attribution.

## What the prompt asks for

- A price spike as a visible, time-bound opportunity, not a hidden number change.
- Teaching that spikes are temporary and revert, so selling into strength beats chasing the top.
- A clear window: what spiked, by how much, since when, and what remains of the usual duration.
- Honesty that the bumped close is real but the next close may be lower.
- Attribution afterwards: "you sold 2 days into the spike at $5.14; the price is now $4.71".
- No flashing, sound-only cues or panic design.
- An Event card in the journal Alerts tab, a spike badge on the Price board, a Market desk banner and a sell-dialog event line.
- Sell all / sell part / limit order / hold, each with a preview warning.
- A settlement ticket that separates the spike adjustment from the base price.
- Event history with magnitude, duration, whether the player sold, and the difference from the post-event price.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`), Manual (`/play`), AI cockpit (`/ai`).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spike visible and time-bound | partial | partial | partial | `MarketEventBoard` lists active events with severity, name and days left (`market-depth.tsx:762`); Alerts tab shows generic alert text (`journal-panel.tsx:346`); no badge on price rows. |
| Magnitude, since when, usual duration left | partial | no | no | `spikeMultiplier` badge "price ×N" (`market-depth.tsx:773`, `market-desk.tsx:713`); remaining days from `phasesRemaining` (`observation.ts:675`); no pre-spike close and no typical duration band. |
| Sell into the spike with a warning | partial | partial | no | Existing sell forms open (`action-catalog.ts:446`); the sell hint mentions only the haircut (`hints.ts:25`); no spike-aware caution. |
| Ticket separates spike from base | no | no | no | `estimateSale` uses the net quote as one price (`sale-estimate.ts:13`); engine details are itemized only if they carry separate keys (`action-dialog.tsx:265`). |
| Event card with affected lots | no | no | no | No component joins `SaleableLots` with the event or multiplier. |
| Event history and outcome | no | no | no | `desks.market.events` is active-only (`observation.ts:664`); close history has prices but no event rows (`observation.ts:696`). |
| "If the spike ends before you sell" compare | no | no | no | No pre-spike net is computed anywhere. |
| Resolution line with final magnitude and outcome | partial | partial | no | The engine writes a start/end notice (`market-system.ts:391`); the text names the tick, not the player's outcome (`:413`). |
| No colour/motion dependence | partial | partial | partial | The board is textual, but the stage ladder and duration bar do not exist, so there is nothing to make accessible yet. |
| Same seed, same event and bumped close | yes | yes | yes | The event roll is seeded (`events.ts:502`) and the bump is `round(price × spikeMultiplier)` (`market-system.ts:509`). |

## Gaps

- The spike's size relative to the unshocked close is only implied by the "×N" badge; there is no "corn +9%" chip and no pre-spike close on screen. `recentCloses` does contain earlier closes (`observation.ts:696`) but nothing marks which one preceded the event.
- `MarketEventView` is projected without `startDay` even though the protocol allows it (`observation.ts:674`, `protocol.ts:1087`), so "since when" and a stage ladder cannot be shown.
- No duration expectation: the event's expiry is known, but the "typically 3-6 days" band lives in event design, not the observation.
- The price board row has no spike tag; only the events card header shows the multiplier (`market-desk.tsx:713`).
- Affected lots are not listed with their spike-adjusted value, although `SaleableLots` has crop, quantity and quote (`market-depth.tsx:52`) and the multiplier is in context.
- The sell dialog never says "this price may not last"; the guided ticket shows one net quote with no spike/base split (`sale-estimate.ts:19`).
- Event resolution leaves no history row with the player's action, and the Inbox notice is raw tick text (`market-system.ts:410`).
- `buildSuggestions` notices an active market event but attaches no action (`suggestions.ts:260`).
- Post-sale attribution is absent; the journal only records the turn receipt (`journal-panel.tsx:159`).

## Proposed UX

- **Event strip** above the Market board, one row per active event: `⚡ Price spike · corn +9% · day 2 of usually 3-6 · ends day 214 · 3 lots affected`. Buttons `Sell into it` and `Hold`. It replaces the bare "Market events" heading and keeps the multiplier as a muted secondary fact.
- **Price board tag:** a small `spike` tag beside the delta chip, with the price itself always the authoritative close. Tooltip and text alternative: "Includes a +$0.44 spike. Base close $4.70."
- **Event drawer** (click the strip): a four-step ladder `watch → warning → active → resolved`, pre-spike close, current close, multiplier, expected duration band with a text bar ("day 2 of typically 3-6"), and a table of affected lots: lot, crop, quantity, spike value, value if reverted, difference.
- **Sell dialog spike line:** `Base price $4.70 + spike $0.44 = $5.14/bu`, then fees and net; a caution sentence with a number: "Spikes usually last 3-6 days; you are on day 5." The warning is in the normal reading order, not a tooltip.
- **Ticket:** a separate `Spike adjustment` line above the base price, labelled `estimate` until the engine settles it, so the player sees exactly what the event paid.
- **After the sale:** journal line "You sold 2 days into the spike at $5.14. The price is now $4.71." No scolding; if the spike was still active, "The spike is still active; watch the reversion."
- **Resolution:** an Inbox line with the final magnitude and the player's outcome, plus a history row in the Market desk: date, commodity, peak magnitude, duration, sold or held, and realized versus post-event close.
- **Empty state:** "No market events today" with one sentence on how spikes arrive.

## Data and server needs

- Add `preEventCloseCents` per affected crop and an explicit `magnitudePct` (or keep `spikeMultiplier` and derive the percentage from the unshocked base) to `desks.market.events`; `basePricesCents` already holds the unshocked close (`markets.ts:70`).
- Include `startDay` in `marketEventViews` (`observation.ts:674`); the protocol already declares it (`protocol.ts:1087`).
- A typical-duration band for `price_spike` from the event definition or a published constant; the UI must not invent "3-6 days".
- Resolved-event history: the active-only filter (`observation.ts:664`) hides the past, so a bounded history projection or the Inbox notices must be joined into rows.
- The settlement split needs the engine to return `basePriceCents` and `spikeAdjustmentCents` on the sale preview and settlement; the client can only estimate the split from `price / multiplier` and must label it.
- Affected-lot values can be joined client-side from `SaleableLots` and the multiplier, but the per-lot engine quote already includes the spike (`spotQuoteForLot`, `markets.ts:852`), so show the engine quote as the settled number and the reverted value as an estimate.
- A per-lot `spikeAdjustedCents` and `unshockedCents` pair on `SaleableLotView` would remove the client arithmetic entirely.

## Accessibility

- No flashing, strobing or shake; the spike is a badge, a word and a number change.
- Reduced motion turns any ticker into a static list and disables the duration-bar animation; the bar always has a text twin ("day 2 of typically 3-6").
- Magnitude and direction are text ("+9%", "up"), never colour alone.
- Screen readers announce the event once when it becomes active and once when it resolves, politely, never assertively.
- The sell-dialog caution is part of the reading order, and the ticket's spike line is a labelled row, not a colour.
- Every price keeps its unit and the ticket keeps the base/spike/net hierarchy.

## Player mental model and learnability

- **Prerequisites:** the student has a lot to sell and knows a price can move up and back down.
- **Likely misconception:** the spike is the new price. Every spike surface must show the pre-spike close and a duration expectation so it reads as temporary.
- **First success:** sell part of a lot into a spike and see the spike line separated from the base price on the ticket.
- **Teaching order:** notice the badge, read the event drawer, sell part, watch the event resolve, then compare with the post-spike close in history.
- **Safe practice:** the first spike is read-only, and holding is always a labelled choice with the reversion risk attached.

## Usability risks

- **Chasing the spike top** - prevention: the duration text says "day 2 of typically 3-6" and the warning carries a number; recovery: history shows the realized sale versus the post-event close.
- **Confusing the spike with a permanent price change** - prevention: the drawer shows the pre-spike close beside the current one; recovery: the resolved event posts the final magnitude and the player's outcome.
- **Missing the window entirely** - prevention: a badge on the board and an Alerts entry; recovery: the history row shows the missed delta and what a limit order would have done.
- **Trusting the ticket's spike line as guaranteed** - prevention: the line is labelled `estimate` until settlement and the caution stays visible through confirmation; recovery: the settled ticket and cash entry are the final word.

## Emotional experience and pacing

- **Before:** a jolt of opportunity - the board jumped.
- **During:** quick, focused deliberation between selling and holding.
- **After:** satisfaction if sold into strength; a calm lesson if it reverted first.
- **Peak and ending:** the sale inside the window is the peak; the event resolution line is the ending. Remove panic design - no flashing, strobing or countdown sirens.

## Juice and feedback moments

- **Spike activates** (level 2): the badge appears beside the price with the magnitude and the ladder step; reduced motion: static badge; sound: none.
- **Sell into the spike** (level 3, milestone): the ticket reveals the spike line above the base price; reduced motion: all lines at once; sound: one bright coin, opt-in.
- **Event resolves** (level 1): the ladder marks resolved and the history row lands; reduced motion: same; sound: none.

## Open questions

- Do students sell into strength, or wait for more? A short heuristic walkthrough of the first event would say.
- Is a duration bar more honest than a countdown to a single number?
- Should holding through a spike ever be rewarded, or does that teach the wrong lesson?

## Acceptance criteria

- [ ] A student can read the event and sell without reading JSON or a tool name.
- [ ] The sale keeps its preview and confirmation before dispatch.
- [ ] The event and the player's action are visible in the journal/inbox and can be inspected.
- [ ] The spike's magnitude, age and remaining typical duration are visible before selling.
- [ ] The ticket separates the spike adjustment from the base price (labelled estimate until settled).
- [ ] The UI never claims a spike price is guaranteed to last.
- [ ] The event appears and resolves without relying on colour or motion.
- [ ] The same seed produces the same event and the same bumped close.

## Core dependencies (out of scope)

- The seeded event roll that creates a spike and the magnitude ceiling that bounds it (`events.ts:496`, `market-system.ts:494`).
- The market step that writes a persistent bumped evening close which later sales read (`market-system.ts:485`).
- Whether active events are exposed in the observation before a sale; the UI cannot show what the engine does not publish.
- The event lifecycle and duration model the duration text would describe.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The spike's size relative to the unshocked close is only implied by the "×N" badge; there is no "corn +9%" chip and no pre-spike close on screen. `recentCloses` does contain earlier closes (`observation.ts:696`) but nothing marks which one preceded the event.
  - `MarketEventView` is projected without `startDay` even though the protocol allows it (`observation.ts:674`, `protocol.ts:1087`), so "since when" and a stage ladder cannot be shown.
  - No duration expectation: the event's expiry is known, but the "typically 3-6 days" band lives in event design, not the observation.
  - The price board row has no spike tag; only the events card header shows the multiplier (`market-desk.tsx:713`).
  - Affected lots are not listed with their spike-adjusted value, although `SaleableLots` has crop, quantity and quote (`market-depth.tsx:52`) and the multiplier is in context.
  - The sell dialog never says "this price may not last"; the guided ticket shows one net quote with no spike/base split (`sale-estimate.ts:19`).
  - Event resolution leaves no history row with the player's action, and the Inbox notice is raw tick text (`market-system.ts:410`).
  - `buildSuggestions` notices an active market event but attaches no action (`suggestions.ts:260`).
  - Post-sale attribution is absent; the journal only records the turn receipt (`journal-panel.tsx:159`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
