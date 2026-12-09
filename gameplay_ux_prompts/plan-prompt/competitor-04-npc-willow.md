# Neighbour Willow (NPC competitor) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/competitor-04-npc-willow.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"Even the small neighbour matters." The player discovers that Willow's apiary and forage operation, though tiny, registers in the honey and pollination channels, and learns that market pressure comes in different sizes.

## Goals

- Give the small competitor a real, visible role: supply pressure in the apiary and forage channels and a relative NAV row, without inflating its scale.
- Show where Willow's pressure lands: honey prices, pollination contract availability and forage competition.
- Keep the NPC scripted and seeded, with a published band rather than hidden state.
- Preserve the official-board separation for relative NAV.
- Teach proportion: a small operation can still matter in a narrow channel, and the player should read the channel, not just the acreage.

## Where it appears

- **Guided Farm:** a Neighbours card with Willow's one-line description; a channel note in the apiary or pollination screens when supply is tight.
- **Manual:** Market → Neighbours table; Apiary and Pollination panels with regional supply; More Tools index for the competitor view.
- **AI cockpit:** Willow's rows in observation, the model's hive or pollination decisions, and the channel outcome.

## Core loop

1. The player opens the apiary or pollination screen and sees a regional supply note.
2. They inspect the Neighbours table and find Willow's small operation with its apiary and forage enterprises.
3. They compare honey sale prices or pollination contract availability with the current pressure.
4. They choose a response: sell now, hold, take a pollination contract or expand hives.
5. They check the relative NAV strip as unofficial context.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View apiary channel | Market → Apiary | None | Honey price, regional supply, contract availability |
| View neighbours | Market → Neighbours | None | Willow row with enterprises, band, relative NAV |
| Inspect supply | Apiary → Supply detail | Channel | Attribution of neighbour supply in plain language |
| Sell honey | Apiary → Sell | Quantity, buyer | Sale at the shown price |
| Take pollination contract | Pollination panel | Contract, hives | Contract accepted or a specific refusal |

## Screens and panels

- **Willow row:** name, "Small apiary and forage operation", acreage band, enterprises, published band, relative NAV.
- **Apiary channel panel:** honey price, recent trend, regional supply note with neighbour attribution, and a list of available pollination contracts.
- **Supply detail:** a chart with a data table and a sentence explaining that neighbours are seeded actors and the band is a range.
- **Relative NAV strip:** farm and neighbours, labelled unofficial.
- **Empty state:** "No neighbours in this run" with the channel shown without attribution.

## Feedback and consequences

- **Before commitment:** the honey sale preview shows the current price and the supply pressure; a pollination contract shows the terms and the competing demand.
- **After commitment:** realised price or accepted contract, ledger line and journal entry.
- Willow's small size is stated honestly; the UI does not pretend she is a major competitor or ignore her entirely.
- Relative NAV stays out of the result card and leaderboard.

## Progression and unlocks

- Appears when the player first keeps hives, plants pollinator forage or opens the apiary market. Early game is about noticing the channel; later the player manages contracts and hive expansion around regional supply.

## Failure and recovery

- **No contracts available:** explain that regional demand is met and suggest the next window or another channel.
- **Stale price:** warn and refresh before confirming a sale.
- **No arena:** show the channel without fake neighbour attribution.
- **Competitor view error:** inline retry with the last known rows marked stale.
- Failed actions change no cash, hives or contracts.

## Workers and automation

- Hive care and pollination contract work can be scheduled as crew duties; the apiary panel links to them.
- The AI cockpit shows the model's hive and contract decisions beside the supply evidence.

## Accessibility and comfort

- Enterprise and channel names are full words; bands are labelled ranges.
- Charts have data-table alternatives.
- Prices use units and tabular figures.
- Tables are keyboard sortable with visible focus.
- Reduced motion disables chart transitions.

## Player mental model and learnability

- **Prerequisites:** the student keeps hives or opens the apiary market and knows honey has a price and pollination contracts exist.
- **Likely misconception:** "a tiny neighbour cannot matter." Willow's apiary and forage enterprises register in narrow channels, so the point is to read the channel, not the acreage.
- **First success:** see the regional supply note, find Willow's row, and compare the honey price or contract availability with that pressure.
- **Teaching order:** notice the channel note, identify the neighbour, read supply attribution, then choose sell, hold, contract or expand hives.
- **Safe practice:** the honey sale preview and the contract terms are shown before commitment, so the student can weigh pressure without selling.

## Usability risks

- **Inflating or ignoring Willow** - prevention: her band and enterprises are stated exactly, and the row says "Small apiary and forage operation"; recovery: the supply detail explains that a small operation can move a narrow channel.
- **Accepting a pollination contract without terms** - prevention: the terms and competing demand appear before acceptance; recovery: a refusal names the reason and the next window.
- **Selling on a stale honey price** - prevention: the sale preview shows the current price; recovery: a price-changed warning requires confirmation.
- **Assuming neighbour attribution when the arena is absent** - prevention: the channel shows without attribution under "No neighbours in this run"; recovery: the seeded-actor caption explains why no name appears.

## Emotional experience and pacing

- **Before:** curiosity about who else is in the honey and pollination market.
- **During:** attentiveness as the supply note explains why contract availability tightened.
- **After:** a fair-competition feeling - the small neighbour is neither a joke nor a boss.
- **Peak and ending:** the moment a contract becomes unavailable and the supply note explains it is the peak; the accepted contract or a well-timed honey sale is the ending. Remove any feeling of unfairness.

## Juice and feedback moments

- **Supply detail chart** (level 1): the chart marks the latest supply change with a plain-language caption; reduced motion: no chart transition; sound: none.
- **Contract accepted** (level 2): the contract card fills in and hive assignment shows; reduced motion: final card state; sound: paper stamp, opt-in.
- **Honey sale** (level 2): the price counts to the settled value with units; reduced motion: final values; sound: jar clink, opt-in.
- **Empty-state channel** (level 0): the channel shows price and trend without neighbour attribution; reduced motion: same; sound: none.

## Open questions

- Do students connect "regional supply" to a specific neighbour, or does the supply note need her name inline?
- Should pollination contract availability be attributed to Willow at all, given how small her operation is?
- Is the honey channel the right first place to teach "proportion over size", or is another channel clearer?

## Acceptance criteria

- [ ] A student can see that a small neighbour still affects the apiary and pollination channels.
- [ ] Supply pressure is attributed in plain language and shown with the channel price.
- [ ] Pollination contracts show availability and terms before acceptance.
- [ ] Relative NAV is labelled unofficial and excluded from the score.
- [ ] Willow's small scale is represented honestly, neither inflated nor ignored.
- [ ] The same seed reproduces the arena.
- [ ] An absent arena is shown honestly.

## Core dependencies (out of scope)

- NPC seeded economics, apiary supply pressure and arena advancement are core/runner-owned; the UI reads the published channel data.
- Honey and pollination settlement are engine mechanics; the UI presents outcomes rather than recomputing them.
