# Power export meter - gameplay UX prompt

> Adapted from `prompts/plan-prompt/energy-04-power-export-meter.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You already own a solar array or turbine; now you learn that the power you do not use can be sold. The meter is the satisfying "and there is more" moment: a small dial in the power panel that turns sunshine and wind into a second cheque - if the grid is up and the paperwork is settled.

## Goals

- Make the export meter understandable as a financial meter, not a purchasable building.
- Show the chain: site settles -> meter is credited -> 50% is exported -> 8¢/kWh -> quote -> cash.
- Keep export and contract settlement clearly separate so players do not double-count.
- Handle grid outages, liens and duplicate settlement gracefully.
- Teach that a caller cannot set the kWh or the price; the meter is the authority.

## Where it appears

- **Guided Farm:** a Power Panel card "Export meter" with a meter gauge, a quote, and a "Sell exported power" action once the contract has settled.
- **Manual:** the power panel and export meter detail with receivables and settlement history.
- **AI cockpit:** the sequence of settle-contract, meter-credit and export-settlement calls with the meter value at each step.

## Core loop

1. **Notice:** the power panel shows "Surplus power available" after a site settles.
2. **Choose:** sell the export now or wait for a better metered balance.
3. **Confirm:** the quote preview - metered kWh x 50% x $0.08.
4. **See:** the cash or receivable receipt, and the meter reset.
5. **Next:** watch the next season's meter and keep the grid online.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Settle energy contract | Site card | - | Credits the export meter from metered kWh |
| View export meter | Power panel | - | Metered kWh, share, price and quote |
| Sell exported power | Meter card "Sell" | - | Posts cash or receivable once |
| Inspect settlement | Receipt history | - | Past exports with dates and amounts |
| View outage | Power banner | - | Grid-down status and next enabling action |

## Screens and panels

- **Power panel:** grid status, total generation, on-farm use, surplus and the export meter as a labeled dial.
- **Export meter card:** metered kWh, "50% exported", "$0.08/kWh", a live quote in dollars, and a Sell button with the enabling-tool reason when disabled.
- **Export receipt:** kWh exported, price, gross, any lien deduction, net, and the ledger line.
- **Grid outage banner:** "The grid is down - export is paused" with the outage days and a retry when it clears.
- **Settlement history table:** date, source site, metered kWh, exported kWh, amount.

## Feedback and consequences

- **Before selling:** the quote is always shown and is never editable; if the player tries to type a kWh or price, the field is read-only with a tooltip "Your meter sets this."
- **After selling:** the meter visibly drops to zero and the receipt appears in the inbox.
- **Outage:** the Sell button is disabled with a plain reason; no cash is minted.
- **Lien:** proceeds are held with an explanation and a link to the lien, not silently swallowed.
- **Duplicate:** "Already sold for this meter reading" with a link to the receipt.

## Progression and unlocks

- Appears after the first solar or wind settlement, with a one-step tutorial: settle -> meter -> sell.
- The settlement history and multi-site totals unlock after three exports.
- The power panel grows to show the grid status once an outage has been experienced.

## Failure and recovery

- No meter balance: "Nothing to export yet. Settle your energy contract first." with a link.
- Caller-supplied kWh or price: impossible in the UI; the field is read-only.
- Duplicate settlement: friendly refusal with the prior receipt.
- Grid outage: paused state with the outage count and a "try again" when it clears.
- Lien-blocked: explanation, amount held, and the release path.
- Every error keeps the meter value visible.

## Workers and automation

- No crew. The plan queue can schedule a yearly export; the advisor can suggest "export after settlement", and the copilot can propose it for approval.
- Automation is a suggestion, never a silent auto-sale in Manual.

## Accessibility and comfort

- The meter has a numeric value and a text description, not just a dial.
- The quote is announced as "Your exported power is worth $X".
- Keyboard path from the power panel to the Sell confirm.
- Color is not the only outage signal; reduced motion keeps the dial static.

## Acceptance criteria

- [ ] A student can explain where export money comes from without reading JSON.
- [ ] The quote is visible and read-only before selling.
- [ ] Contract settlement and export are separate steps with separate receipts.
- [ ] Grid outage disables export with a plain reason.
- [ ] A duplicate sale is refused and linked to the earlier receipt.
- [ ] Lien-blocked proceeds are explained, not hidden.
- [ ] Meter, receivable and cash survive save and year boundary.

## Core dependencies (out of scope)

- Metered kWh must flow from a real site settlement; the meter cannot invent power.
- Export share, buy price and the contracted floor are server constants.
- Grid outage gating and lien-release rules are engine-side gates the UI can only surface.
- Whether the optional power-availability NAV bucket has a producer is a core question.
