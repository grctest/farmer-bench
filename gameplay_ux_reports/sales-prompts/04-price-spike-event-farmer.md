# Price spike event - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/04-price-spike-event-farmer.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - the engine does create a bounded price spike, bumps the evening close and writes a notice, but the dashboard has no event card, spike badge, market banner, spike line in the sell dialog or event history; a player can only sell through a generic form and never see that an event is happening.

## What the prompt asks for

- A price spike as a visible, time-bound opportunity rather than a hidden number change.
- The window: what spiked, by how much, since when, and what remains of the usual duration.
- Honesty that the bumped close is real but the next close may be lower.
- Post-hoc attribution: "you sold 2 days into the spike at $5.14; the price is now $4.71".
- An Event card in the journal Alerts tab, a spike badge on the Price board, a Market desk banner and a sell-dialog event line.
- Sell all / sell part / limit order / hold, each with a preview warning that the price may not last.
- A settlement ticket that separates the spike adjustment from the base price.
- Event history with magnitude, duration, whether the player sold, and the difference from the post-event price.
- No flashing, sound-only cues or panic design; the event appears and resolves without relying on colour or motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See an active event | no | no | no | `spikeMultiplier` lives in `MarketState` (`engine/markets.ts`) but nothing in `src/_astro` renders it. |
| Event card with window and affected lots | no | no | no | No component models an event; `JournalPanel` shows only alerts/deadlines strings. |
| Sell into the spike | partial | partial | partial | Generic `sell` chore (`game/action-catalog.ts#DEFINITIONS`) or `sell_product`/`sell_spot` form; the bumped close is used by the engine. |
| Sell preview with spike line | no | no | no | `PreviewResults` shows code, changed sections and flat details (`components/play/preview-results.tsx`); no base/spike split. |
| Post-sale history and outcome | no | no | no | No market history view; journal is client-local (`game/language.ts`). |
| Event resolution notice | no | partial | no | The engine appends a `PRICE_SPIKE_CLOSE` notice (`engine/market-system.ts:394`); only visible if the player calls `get_notices` and reads Inbox text. |
| Non-motion, non-colour signalling | n/a | n/a | n/a | Nothing exists to signal. |

## Gaps

- `spikeMultiplier` and `basePricesCents` are in the market state but no client component reads them; the current close is the only number a player ever sees, and only as a raw `pricesCents` map in a tool response.
- Active event lifecycle (start, warning, active, resolved) is not projected into `TurnContext`; `context.observation` carries it but nothing renders that.
- There is no market banner or price board to attach a spike badge to (see report 01).
- The sell flow cannot show "Base $4.70 + spike $0.44 = $5.14/bu" because the preview envelope does not carry the split.
- The `PRICE_SPIKE_CLOSE` notice is technical wording in a raw notice list; it is not attributed to a commodity, magnitude or remaining duration.
- The journal records submitted calls, not event outcomes, so a missed or taken window is never reviewed.

## Proposed UX

- **Event banner** at the top of a new `MarketDeskDialog` and a compact chip in the `Hud`: "Price spike: corn +9% · active · day 2 of typically 3–6" with a stage ladder (watch → warning → active → resolved) rendered as words and dots.
- **Event card** in the journal Alerts tab: headline, magnitude chip with sign and word, pre-spike close, current bumped close, days active, duration band, affected lots with spike-adjusted value, and actions `Sell into the spike`, `Set a limit order`, `Hold`, `Chart`.
- **Price board badge**: a small tag next to the commodity price; the number remains the authoritative close.
- **Sell dialog spike line**: "Base price $4.70 + spike $0.44 = $5.14/bu", then fees and net; a caution sentence with numbers ("Spikes usually last 3–6 days; you are on day 5"), never a scary icon.
- **Settlement ticket**: spike adjustment as its own line, base price, fees, net.
- **Event history** tab: date, commodity, magnitude, duration, whether the player sold, realized price and the post-event price difference.
- **Hold state**: the card marks "holding" and keeps the reversion risk visible until resolution.
- Empty state: "No market events today" with a one-sentence explainer.

Primary flow: banner appears → open event card → compare bumped and pre-spike close → choose sell part / order / hold → preview with spike line → confirm → ticket in journal/Inbox → resolution line in history.

## Data and server needs

- Project active events into `TurnContext` (`MarketEventView`: `eventId`, `commodity`, `magnitudePct`, `startDay`, `expectedDurationBand`, `stage`, `spikeMultiplier`, `basePricesCents`) from `state.events` and `state.market`.
- Expose `spikeMultiplier` and `basePricesCents` in the market projection so the sell dialog can split base from spike.
- Include the affected lots with their spike-adjusted value in the event view (inventory projection).
- Extend `PreviewResult`/sale result with `basePriceCentsPerUnit`, `spikeAdjustmentCentsPerUnit`, `netCents` so the ticket line is real, not inferred.
- Surface `PRICE_SPIKE_CLOSE` notices as structured Inbox entries with commodity and magnitude instead of a raw notice string.
- Keep the seeded event roll redacted from the client; only the realized event is shown.

## Accessibility

- No flashing, strobing or shake; the spike is a badge, a word and a number change.
- Reduced motion turns any ticker into a static list and disables the duration-bar animation.
- Magnitude and direction are always text ("+9%", "up"), never colour alone.
- Screen readers announce the event once when it becomes active and once when it resolves (aria-live region).
- The sell dialog warning is in the normal reading order, not a tooltip.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The spike's magnitude, age and remaining typical duration are visible before selling.
- [ ] The settlement ticket separates the spike adjustment from the base price.
- [ ] The UI never claims a spike price is guaranteed to last.
- [ ] The event appears and resolves without relying on colour or motion.
- [ ] The same seed produces the same event and bumped close.

## Core dependencies (out of scope)

- The seeded event roll that creates a spike and the magnitude ceiling that bounds it (`engine/market-system.ts`, `engine/events.ts`).
- The market step that writes a persistent bumped evening close which later sales read.
- Whether active events are exposed in the observation before a sale; the UI cannot show what the engine does not publish.
- The event lifecycle and duration model that the countdown describes.
