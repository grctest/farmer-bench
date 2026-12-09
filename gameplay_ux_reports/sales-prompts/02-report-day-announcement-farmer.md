# Report day announcement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/02-report-day-announcement-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the market-rhythm engine already has four report days, an enable switch, a calendar readout and report alerts, and these are reachable as a generic `manage_markets` form whose results land in the Inbox and Alerts, but there is no calendar card, briefing, scenario strip or post-report result card.

## What the prompt asks for

- Four fixed report days turned into a visible, learnable rhythm rather than hidden randomness.
- A pre-report decision (hold, hedge, sell part, do nothing) with a clear risk read.
- The announcement result and its effect on offers shown within one evening, with direction and size attributed.
- A Market calendar card, a countdown chip in the Deadline tab, a day-before suggestion and a post-report result card.
- `manage_markets` with an "enable market reports" action and a report readout.
- A briefing: what the report measures, the historical band, the player's exposure and a plain risk line.
- A scenario strip (favourable / flat / unfavourable) and a result card with old and new close.
- A report history table with date, band, realized step and what the player did.
- Honest state when reports are off, and no silent overnight change for a player who does nothing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Report calendar with four days and bands | no | partial | no | `manage_markets` `calendar` action returns `MARKET_REPORTS` (`tools/registry/market-rhythm.ts`), but only as generic form output in the Inbox text. |
| Enable/disable reports | partial | partial | partial | `manage_markets` `enable` action exists; in Guided it is a specialist form in `ToolIndexDialog`, in Manual a `SchemaForm`, in AI a transcript call. |
| Countdown chip in Deadline tab | no | no | no | `DeadlineList` renders engine deadlines only (`components/play/evidence-lists.tsx#DeadlineList`); nothing projects report countdowns. |
| Pre-report briefing with exposure | no | no | no | No component reads positions, lots or cash needs together. |
| Scenario strip | no | no | no | No projection exists on the client or server. |
| Post-report result card | no | no | partial | Report alerts may appear as alert text; the AI transcript shows tool calls, not attributed steps. |
| Report history | no | no | no | `RecordsDialog` lists entity ids only; no market history view. |
| Honest "reports off" state | no | no | no | Nothing displays rhythm state; the form result is the only clue. |

## Gaps

- Rhythm state (`reports on/off`, next report, bands) is never rendered outside a raw tool response; `Hud` has no market chip and `JournalPanel` only shows alerts/deadlines already produced by the engine.
- The `manage_markets` form is labelled with the tool name and an `action` enum, so the player must know that "enable" is a market-report action.
- A player who does nothing receives no journal entry for a report step; the guided journal only records actions the player submitted (`islands/GameScreen.tsx#recordTurnResult`).
- No exposure computation (bushels held, contracts, cash need) is exposed to the client; `TurnContext` carries inventory aggregates and finance but no contract or position summary.
- The alert list shows a message string with no report name, step size or new close.
- There is no history of past reports, so the "learn the rhythm" goal is impossible.

## Proposed UX

- **Market calendar card** in the right column of Guided Farm (below `Hud`), and as the first tab of a new `MarketDeskDialog`: a year strip with the four report days, the next one highlighted, "in 2 days" as text, and a status pill "Reports on" / "Reports off" with the enable button inline.
- **Report briefing** opened from the calendar: name, day, what it measures in plain words, published band, last year's move, exposure summary (bushels by crop, open contracts, cash need) and a risk sentence.
- **Scenario strip**: three columns - favourable / flat / unfavourable - each showing the estimated change in lot value and contract P&L with an "estimate" label.
- **Choose**: buttons `Hold`, `Sell part`, `Set a limit order`, `Hedge` (disabled with a reason when futures are not unlocked) that open the existing sale or order dialogs prefilled.
- **Result card**: on the evening of the report, a journal entry with the report name, drawn step ("corn −0.9%"), old and new close, the player's exposure effect in dollars, and `Sell now` / `See board` actions.
- **Report history** tab: table of date, report, band, realized step, player action and outcome.
- Empty state: "Your first report is on day 90. Nothing to do yet except learn the calendar."

Primary flow: see countdown → open briefing → read exposure and scenarios → choose hold/sell/order → confirm → read result card → check history.

## Data and server needs

- Project report calendar, next report day, bands and rhythm-enabled state into `TurnContext` (new `MarketRhythmView` in `protocol.ts`), sourced from `engine/market-rhythm.ts`.
- Add a position/contract summary to `TurnContext`: open forward contracts and futures positions per crop, plus a cash-need figure from finance.
- Add a server-computed scenario projection (bounded step × exposure) that returns its assumptions, or expose the band and let the client compute a clearly labelled estimate.
- Persist report outcomes in a history view the client can page, or expose them through an existing observation slice.
- Ensure `manage_markets` is represented as a first-class guided chore ("Market reports") instead of a specialist tool form.
- Feed report results into the Inbox even when the player did nothing (`sessions/manager.ts` evening pass), so the "no silent overnight change" criterion is met.

## Accessibility

- Countdowns are text ("2 days") with a date, not only a shrinking bar.
- The calendar has a list view with the same information for screen readers and narrow screens.
- Result cards pair colour with an arrow and words ("down 0.9%").
- Keyboard: calendar → briefing → action → confirm, with focus trapped in the dialog (reuse `hooks/use-focus-trap.ts`).
- Reduced motion disables calendar pulses and number roll-ups.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The four report days, their bands and the next countdown are visible before any decision.
- [ ] Whether reports are enabled is always displayed, and enabling is one visible action.
- [ ] The post-report card attributes the price change and shows the new close.
- [ ] A player who does nothing still gets the result in the journal.
- [ ] Replaying the same seed reproduces the same report steps.

## Core dependencies (out of scope)

- The nightly market-rhythm advance and the seeded bounded step that move the close (`engine/market-rhythm.ts`).
- Whether rhythm is on by default in a raw run; the UI must reflect the real state rather than assume it.
- The finance path that turns a changed close into cash or receivables when the player sells.
- Catalog data for report days, affected products and volatility bands.
