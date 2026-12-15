# Neighbour Willow (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-04-npc-willow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the apiary desk already publishes hive health, bloom, forage and pollination-overlap readouts and the Neighbours desk draws an apiary channel with an honest honey-price basis and an explicit "no modelled supply pressure" line, but Willow's apiary and forage operation does not register in any honey or pollination channel, there is no supply chart or attribution to read, and pollination contracts are a bare id-and-label list with no terms, availability or acceptance in the desk.

## What the prompt asks for

- Give the small competitor a real, visible role: supply pressure in apiary and forage channels plus a relative NAV row, without inflating her scale.
- Show where Willow's pressure lands: honey prices, pollination contract availability and forage competition.
- Keep Willow scripted and seeded, with a published band rather than hidden state.
- Preserve the official-board separation for relative NAV.
- Teach proportion: a small operation can matter in a narrow channel, so read the channel, not the acreage.
- Guided Farm: a Neighbours card with Willow's one-line description and a channel note in the apiary or pollination screens when supply is tight.
- Manual: Market -> Neighbours table, Apiary and Pollination panels with regional supply, and a More Tools entry.
- Screens: a Willow row (name, "Small apiary and forage operation", acreage band, enterprises, published band, relative NAV), an apiary channel panel (honey price, trend, regional supply note with attribution, pollination contracts), supply detail (chart, data table, seeded-actor sentence), and an unofficial relative NAV strip.
- Sale and contract forms are pickered and bounded: buyer from the outlet list, quantity bounded by jars or pounds, contract from the available list, hives from owned hives - price and supply read-only with ¢/lb.
- Feedback: honey sale preview with the current price and supply pressure; contract terms and competing demand before acceptance; realised price or accepted contract with ledger and journal after; Willow's small size stated honestly, neither a joke nor a boss.
- In-dialog receipts: honey sale ends with quantity x price = total, the supply note at sale and the buyer; contract acceptance ends with terms, assigned hives and window; neither receipt credits Willow's supply as the player's gain.
- Failure and recovery: no contracts (say demand is met, suggest a window or channel), stale price (warn and refresh), no arena (channel without attribution), competitor view error (inline retry with stale rows), and failed actions change no cash, hives or contracts.
- Accessibility: full words for enterprises and channels, labelled bands, chart table alternatives, tabular prices with units, keyboard-sortable tables, reduced motion, a 360 px stack with 44 px Sell/Accept targets and axe-clean with the contract dialog open, and `Regional supply - Willow's apiary and forage operation` announced as text with `412 cents per pound`.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Willow row with description, acreage band, enterprises | no | partial | no | Neighbours table shows kind, standing, band, NAV (`neighbours-desk.tsx:406-485`); band falls back to `not reported` (`competitor-plan.ts:64`); catalog crops are links, not rendered (`sessions/records.ts:168-195`) |
| Apiary channel with honey price and unit | yes | yes | no | `Apiary channel` panel `neighbours-desk.tsx:739-802`; `apiaryChannel` `apiary-plan.ts:595-634` |
| Price basis labelled (exchange vs catalog) | yes | yes | no | `exchange_quote` / `catalog_base` / `unpublished` `apiary-plan.ts:609-630`; label rendered `neighbours-desk.tsx:772` |
| Regional supply note attributed to Willow | no | no | no | `NO_NPC_APIARY_SUPPLY_PRESSURE` says the arena shares elevator and contractor capacity only (`apiary-plan.ts:568-569`; shown `neighbours-desk.tsx:773`) |
| Supply detail chart with data table | no | no | no | no chart component on the apiary desk or Neighbours desk for supply |
| Pollination contract availability and terms | partial | partial | no | overlap, delivery basis and settlement risk from `pollinationRows` (`apiary-plan.ts:527-553`) in `apiary-desk.tsx:659-736`; the contracts list shows id and label only (`:712-732`) |
| Contract acceptance in the apiary desk | no | partial | no | the list has no accept control; generic quick actions sit below (`apiary-desk.tsx:730`) |
| Buyers and quantity bounded for a honey sale | no | partial | no | generic sale wizard `grain-sale-wizard.tsx:38-286`; unit shown on the lot (`:192-201`), price read-only |
| Relative NAV labelled unofficial | yes | yes | no | `neighbours-desk.tsx:406-409`; `competitor-plan.ts:76-77` |
| Empty state "No neighbours in this run" | yes | yes | no | `neighbours-desk.tsx:410-412` |
| Seeded-actor caption | no | partial | no | seeded note only for bookings `neighbours-desk.tsx:620-623`; no "never sees your farm" line |
| Disabled contract with a reason | no | no | no | no contract control exists to disable |
| AI cockpit hive and contract decisions with supply evidence | no | no | partial | log stream (`components/ai/log-panel.tsx`); decision trace in Run detail (`decision-trace-panel.tsx:163`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The honey and pollination channels are not modelled for NPC supply at all: the code says the arena shares elevator and contractor capacity only (`apiary-plan.ts:568-569`), so Willow cannot move honey prices or contracts today.
- The apiary channel lives in the Neighbours desk, not the Apiary desk (`neighbours-desk.tsx:739-802` vs `apiary-desk.tsx:836-953`); a student in the pollination tab never sees the honey price or the supply sentence.
- The PollinationTab's contract filter matches any record whose kind or id contains "contract" (`apiary-desk.tsx:671-673`), so ordinary grain contracts can appear under "Contracts"; rows show only id and label, with no terms, window or hives.
- No supply chart, no trend beyond the price change cents, no attribution text, and no "what this means" sentence.
- Willow's enterprises (catalog `alfalfa`, `canola`) and her 60 acres never surface; the row cannot show "Small apiary and forage operation" and the band reads `not reported`.
- No channel note in Guided Farm and no apiary suggestion except hive care (`suggestions.ts:280-300`).
- The empty state exists only in the Neighbours desk; the apiary channel has no "no neighbours in this run" variant, and no caption explains seeded actors.
- There is no disabled-contract state with "No free hives - all 6 assigned" and no next-window link, because no contract control is rendered.

## Proposed UX

- **Willow row** in the Neighbours table: `Willow Creek Apiary`, "Small apiary and forage operation", size chip `Small · under 100 ac`, enterprise words `Alfalfa · Canola`, a standing band, and the relative NAV cell. The size chip is a labelled range with the number in a title, never colour alone.
- **Apiary channel card in the Apiary desk** (moved or duplicated from Neighbours): honey price with unit, a one-line trend (`+2¢/lb since day 9`), a supply note, and a `Supply detail` disclosure. When the arena models no apiary supply, the note reads exactly as today: `No modelled supply pressure...` - honest, not blank.
- **Supply detail drawer** when supply exists: a small line chart with a data table beneath, a marker per supply change, the caption "Neighbours are seeded actors; the band is a range, not their private numbers", and a plain attribution line naming Willow's apiary and forage operation. Without data, the drawer shows the honest absence sentence and what would appear.
- **Pollination contract card** per available contract: overlap days, delivery basis, settlement risk, hives required, hives assigned from owned hives, and an `Accept contract` button. A disabled card reads `No free hives - all 6 assigned` with a link to hive detail, and the next window is listed beside it.
- **Honey sale preview** in the apiary channel: quantity bounded by jars or pounds in the hive, buyer from the outlet list, price read-only with ¢/lb, and a supply note at the moment of sale.
- **Guided Farm note**: when the apiary market opens and a channel is tight, one card `Honey and pollination - Willow's small apiary matters here`, linking to the channel.
- **Primary flow:** open Apiary -> read the honey price and supply note -> open Supply detail -> find Willow's row -> compare contract availability -> accept a contract or sell honey -> read the receipt with the terms and assigned hives.

## Data and server needs

- A modelled NPC apiary or forage supply channel (or an explicit per-channel `notModelled` flag the channel already carries, `apiary-plan.ts:588-591`).
- Contract terms and availability: hives required, window, payment, competing demand, and a next window - the engine already settles contracts (`engine/bees.ts:1665-1850`).
- A per-channel supply attribution and history series, plus a price series for honey with day stamps.
- Willow's enterprise list and a size band in the public competitor projection (`competitor-arena.ts:84-100`).
- A hive-assignment projection so a contract card can show free versus assigned hives.

## Accessibility

- The supply chart has a full data table and a text summary; the table is the content, the chart the decoration.
- Enterprise and channel names are full words; bands are labelled ranges; prices are tabular with units (`412 cents per pound`).
- Contract cards are real buttons with `aria-pressed`/disabled state and a visible reason; the contract dialog traps focus, closes on Escape and returns focus to the card.
- At 360 px the supply table and contract cards stack with no horizontal overflow; `Sell` and `Accept` stay 44 px targets.
- Reduced motion removes chart transitions; colour never distinguishes honey price up from down without the signed number and the word.

## Player mental model and learnability

- **Prerequisites:** the student keeps hives or opens the apiary market and knows honey has a price and pollination contracts exist.
- **Likely misconception:** "a tiny neighbour cannot matter." The channel note explains that a small operation can move a narrow channel, so read the channel, not the acreage.
- **First success:** see the honey price, read the supply note, find Willow's row, and compare contract availability with the pressure.
- **Teaching order:** notice the channel -> identify the neighbour -> read supply attribution -> choose sell, hold, contract or expand hives.
- **Safe practice:** the sale preview and contract terms are shown before commitment, so the student can weigh pressure without selling.

## Usability risks

- **Inflating or ignoring Willow** - prevention: her band and enterprises are stated exactly and the row says "Small apiary and forage operation"; recovery: supply detail explains that a small operation can move a narrow channel.
- **Accepting a pollination contract without terms** - prevention: terms and competing demand appear before acceptance; recovery: a refusal names the reason and the next window.
- **Selling on a stale honey price** - prevention: the sale preview shows the current price; recovery: a price-changed warning requires confirmation.
- **Assuming neighbour attribution when the arena is absent** - prevention: the channel shows without attribution under "No neighbours in this run"; recovery: the seeded-actor caption explains why no name appears.
- **A missing supply attribution reads as "no neighbours"** - prevention: an absent arena says so, never a blank note or a fabricated name; recovery: the caption explains what would appear.
- **A contract with no free hives is disabled silently** - prevention: `No free hives - all 6 assigned` plus a hive-detail link; recovery: the next window is listed beside it.

## Emotional experience and pacing

- **Before:** curiosity about who else is in the honey and pollination market.
- **During:** attentiveness as the supply note explains why contract availability tightened.
- **After:** fair competition - the small neighbour is neither a joke nor a boss.
- **Peak and ending:** the moment a contract becomes unavailable and the supply note explains it is the peak; the accepted contract or a well-timed honey sale is the ending. Remove any feeling of unfairness.

## Juice and feedback moments

- **Supply detail chart** (level 1): the latest supply change gets a plain-language caption; reduced motion: no chart transition, caption stays; sound: none.
- **Contract accepted** (level 2, Guided Farm; level 1 Manual): the contract card fills in and hive assignment appears; reduced motion: final card state; sound: paper stamp, opt-in.
- **Honey sale** (level 2, Guided Farm; level 1 Manual): the price counts to the settled value with units; reduced motion: final values; sound: jar clink, opt-in.
- **Empty-state channel** (level 0): price and trend show without neighbour attribution; reduced motion: same; sound: none.

## Open questions

- Do students connect "regional supply" to a specific neighbour, or does the note need her name inline?
- Should pollination contract availability be attributed to Willow at all, given how small her operation is?
- Is the honey channel the right first place to teach proportion over size, or is another channel clearer?

## Acceptance criteria

- [ ] A student can see that a small neighbour affects a narrow channel, or that the channel has no modelled supply today, without reading JSON.
- [ ] Supply pressure is attributed in plain language and shown beside the channel price when it exists.
- [ ] Pollination contracts show availability, terms and assigned hives before acceptance.
- [ ] Relative NAV is labelled unofficial and excluded from the score.
- [ ] Willow's small scale is represented honestly, neither inflated nor ignored.
- [ ] An absent arena shows "No neighbours in this run", never fabricated attribution or a blank note.
- [ ] A disabled contract carries a visible reason and a next window or hive link.
- [ ] Buyer, quantity and contract are pickered or bounded; price and supply are read-only with units.
- [ ] Sales and contract acceptances end in in-dialog receipts with totals, terms and assigned hives.
- [ ] The same seed reproduces the arena.
- [ ] At 360 px the apiary channel and contract cards do not overflow, and axe is clean with the contract dialog open.

## Core dependencies (out of scope)

- NPC apiary/forage supply, honey-price formation and pollination-contract settlement are core/runner mechanics; the UI presents outcomes rather than recomputing them.
- Willow's seeded economics and arena advancement are core-owned.
- The official-versus-neighbour board separation is a scoring-server concern.
