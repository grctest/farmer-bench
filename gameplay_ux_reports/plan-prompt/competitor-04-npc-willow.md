# Neighbour Willow (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-04-npc-willow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work: Willow's relative-NAV row can render, but the apiary channel panel is dead code, pollination terms live behind a generic tool form, and no NPC supply pressure reaches honey prices or contract availability.

## What the prompt asks for

- Give the small competitor a real, visible role: supply pressure in the apiary and forage channels plus a relative NAV row, without inflating her scale.
- Show where Willow's pressure lands: honey prices, pollination contract availability and forage competition.
- Keep the NPC scripted and seeded, with a published band rather than hidden state.
- Preserve official-board separation for relative NAV.
- Teach proportion: a small operation can matter in a narrow channel, so read the channel, not the acreage.
- Guided Farm: a Neighbours card with Willow's one-line description and a channel note when apiary or pollination supply is tight.
- Manual: Market → Neighbours table, Apiary and Pollination panels with regional supply, More Tools competitor view.
- AI cockpit: Willow's rows in observation, the model's hive or pollination decisions, and the channel outcome.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not attributed or taught; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Willow row with description, band and enterprises | partial | partial | no | `competitorRows` keeps only NAV, standing and band (`competitor-plan.ts:50-69`); band prints `not reported` (`neighbours-desk.tsx:450-452`); enterprise arrays are dropped by the record cap (`records.ts:143-169`) |
| Apiary channel: honey price, supply note, contract list | no | no | no | The panel reads scalar fields and `apiary.contracts` (`neighbours-desk.tsx:285-291`), but `desks.apiary` is the colony array (`observe-views.ts:3689-3855`, `protocol.ts:936`), so the panel never renders (`neighbours-desk.tsx:630-680`) |
| Regional supply attributed in plain language | no | no | no | No apiary supply model; the shared-market basis model is grain-only (`runner/competitors.ts:178-207`) |
| Pollination availability and terms before acceptance | partial | partial | no | `manage_bees` exposes offers, accept and inspect (`tools/livestock/apiary.ts:44-52`); offers carry `feeCentsPerHive`, `maxHives`, `requiredHives`, bloom window and `settlementRisk` (`registry-apiary-contracts.ts:37-47,176-205`), but only through the generic action form |
| Honey sale preview with the current price | partial | partial | no | Generic `sell_product` form; the price board lists commodity prices (`market-desk.tsx:604-638`) and the estimate is `sale-estimate.ts:13-43` |
| Stale honey price warning | no | no | no | No quote version or stale check in the sale path |
| Relative NAV labelled unofficial | yes | yes | no | Unofficial note and caption (`competitor-plan.ts:71-116`, `neighbours-desk.tsx:398-410`) |
| Channel shown without attribution when the arena is absent | partial | partial | no | The relative table says `No neighbours in this run.` (`neighbours-desk.tsx:402-404`), but no apiary channel exists to show |
| Willow's scale stated honestly | partial | partial | no | Two records disagree: 2 ac as a beekeeper neighbour (`neighbours.json:29-38`) and 60 ac as a competitor (`competitors.json:44-56`), with no explanation |
| AI hive/contract decisions and channel outcome | no | no | partial | The cockpit streams logs (`AIScreen.tsx:170-208`); no structured apiary rows |
| Determinism visible | no | no | no | No seed or replay note, though the arena is seeded (`competitor-arena.ts:1-7`) |

## Gaps

- The Apiary channel panel is structurally dead: `desks.apiary` is an array of colony observations, `scalars()` returns nothing for an array of objects, and there is no `contracts` key on it (`neighbours-desk.tsx:285-291`), so the whole panel is hidden.
- Pollination contracts exist in state and on colony rows (`observe-views.ts:3836-3852`), but the only full terms are behind `manage_bees action=offers`; `get_enterprise_status` reports contracts as id and status only (`diversification.ts:440-452`), and no card lists a window, fee per hive, required hives or settlement risk.
- There is no Apiary or Pollination panel in the Market desk; the apiary lives as generic colony records in the Animals desk, with no curated action (`action-catalog.ts` has no apiary entry).
- No neighbour attribution exists for honey or pollination. The engine has no NPC apiary supply pressure; `clearSharedMarket` models grain supply only (`runner/competitors.ts:178-207`).
- Hive proximity is used only as a drift note in the pest triage wizard (`pest-triage-wizard.tsx:188-207`) and in apiary drift geometry (`observe-views.ts:3712-3737`); it is not shown with a honey or contract decision.
- Two Willow identities are presented without reconciliation: the 2-acre beekeeper neighbour and the 60-acre competitor, both labelled "Willow Creek Apiary".
- No empty-state explanation for the honey channel without attribution, and no determinism or fairness note.

## Proposed UX

- **Apiary channel card** in the Market (and linked from Animals): honey price with direction, a regional supply note ("Willow Creek Apiary's forage and hive count tightened honey supply"), and a compact contract list with hives required, fee per hive, bloom window and settlement risk. Each contract row has "Review" → terms → "Accept" or "Cancel".
- **Hive roster strip**: colony id, health, honey on hive, placement, and which contract reserves it; a reservation chip appears on the colony when accepted.
- **Supply detail** dialog: a small chart of honey price and supply over recent days with a data-table toggle, plus one sentence: "Neighbours are seeded actors; Willow's published band is a range, not her private ledger."
- **Sell honey** action from the card with a preview of quantity, current price, hold/withdrawal state and net; a price-changed warning before confirming if the quote moved.
- **Willow row** in the Neighbours table: name, "Small apiary and forage operation", a labelled acreage band, enterprise chips (alfalfa, canola), and relative NAV.
- **Empty state**: "No neighbours in this run", with the honey price and contract list still shown without attribution.
- Primary flow: open the apiary card → read the supply note → find Willow's row → compare honey price and contract availability → accept a contract or sell honey → see the receipt and the reservation.

## Data and server needs

- A typed `DeskViews.apiary` instead of `unknown` (`protocol.ts:936`): colonies with `colonyId`, `healthPct`, `honeyKg`, `forageIndex`, `inBloom`, `waterStressed`, `placement`, `driftGeometry`, plus `contracts[]` with `id`, `status`, `yearIndex`, bloom window, `feeCentsPerHive`, `requiredHives`, `colonyIds` and `settlementRisk`.
- Pollination offers are currently produced inside the tool (`registry-apiary-contracts.ts:176-205`); a bounded read projection would let the UI list them without invoking the generic form.
- Honey price and supply history: `marketPrices` already carries the price (`protocol.ts:1011-1015`); a supply series and neighbour attribution would be new.
- If NPC apiary pressure is ever modelled, publish a `source: 'npc_arena' | 'seeded_regional_market'` label and a per-neighbour band, never exact private hive state.
- Keep official-board separation: relative NAV stays out of any result payload.

## Accessibility

- The supply chart has a data-table alternative and a text summary of the latest move.
- Enterprise names are full words; bands are labelled ranges; contract terms use headings and definition lists, not a wall of key/value text.
- Prices use units ($/kg or ¢/lb) and tabular figures; honey quantity always carries kg or lb.
- The contract card is keyboard operable with focus moved to the terms on open and returned to the trigger on close.
- `prefers-reduced-motion` disables chart transitions and hive-reservation animations (`juice.ts:8-22`).

## Player mental model and learnability

- **Prerequisites:** the student keeps hives or opens the apiary market, and knows honey has a price and that pollination contracts exist.
- **Likely misconception:** "a tiny neighbour cannot matter." Willow's apiary and forage enterprises register in narrow channels, so the lesson is to read the channel, not the acreage.
- **First success:** see the supply note, find Willow's row, and compare the honey price or contract availability with that pressure.
- **Teaching order:** notice the channel note → identify the neighbour → read the supply attribution → choose sell, hold, contract or expand hives.
- **Safe practice:** the honey sale preview and the contract terms are read-only before commitment, so the student can weigh pressure without selling.

## Usability risks

- **Inflating or ignoring Willow** - prevention: her band and enterprises are stated exactly and the row says "Small apiary and forage operation"; recovery: the supply detail explains that a small operation can move a narrow channel.
- **Accepting a pollination contract without reading terms** - prevention: the terms and competing demand appear before acceptance; recovery: a refusal names the reason and the next window.
- **Selling honey on a stale price** - prevention: the sale preview shows the current price and hold state; recovery: a price-changed warning requires confirmation.
- **Trust risk: confusing the 2-acre neighbour with the 60-acre competitor** - prevention: the card labels the apiary neighbour and the arena competitor separately and explains that the first is the hive site, the second the seeded business; recovery: each row links to its own source.
- **Assuming neighbour attribution when the arena is absent** - prevention: the channel shows without attribution under "No neighbours in this run"; recovery: the seeded-actor caption explains why no name appears.

## Emotional experience and pacing

- **Before:** curiosity about who else is in the honey and pollination market.
- **During:** attentiveness as the supply note explains why contract availability tightened.
- **After:** a fair-competition feeling - the small neighbour is neither a joke nor a boss.
- **Peak and ending:** the moment a contract becomes unavailable and the supply note explains it is the peak; the accepted contract or a well-timed honey sale is the ending. Remove any feeling of unfairness.

## Juice and feedback moments

- **Supply detail chart** (level 1): the latest change is marked with a plain-language caption; reduced motion: no chart transition; sound: none.
- **Contract accepted** (Guided Farm 2 / Manual 1 / AI cockpit 0): the contract card fills in and the hive reservation appears; reduced motion: final card state; sound: paper stamp, opt-in.
- **Honey sale** (Guided Farm 2 / Manual 1 / AI cockpit 0): the price counts to the settled value with units; reduced motion: final values; sound: jar clink, opt-in.
- **Empty-state channel** (level 0): the channel shows price and trend without neighbour attribution; reduced motion: same; sound: none.

## Open questions

- Do students connect "regional supply" to a specific neighbour, or does the supply note need her name inline?
- Should pollination contract availability be attributed to Willow at all, given how small her operation is?
- Is the honey channel the right first place to teach "proportion over size", or is another channel clearer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see that a small neighbour still affects the apiary and pollination channels.
- [ ] Supply pressure is attributed in plain language and shown with the channel price.
- [ ] Pollination contracts show availability and terms before acceptance.
- [ ] Relative NAV is labelled unofficial and excluded from the score.
- [ ] Willow's small scale is represented honestly, neither inflated nor ignored.
- [ ] The same seed reproduces the arena, and an absent arena is shown honestly.

## Core dependencies (out of scope)

- NPC seeded economics, apiary supply pressure and arena advancement are core/runner-owned; the UI reads the published channel data.
- Honey and pollination settlement are engine mechanics (`bees.ts`, `registry-apiary-harvest.ts`); the UI presents outcomes rather than recomputing them.
- Whether a neighbour's apiary should influence honey prices or contract demand at all is a core market-design question; the UI must not invent that pressure.

## Progress (2026-12-13)


- **Ledger:** Needs core work · core-deferred (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The Apiary channel panel is structurally dead: `desks.apiary` is an array of colony observations, `scalars()` returns nothing for an array of objects, and there is no `contracts` key on it (`neighbours-desk.tsx:285-291`), so the whole panel is hidden. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - Pollination contracts exist in state and on colony rows (`observe-views.ts:3836-3852`), but the only full terms are behind `manage_bees action=offers`; `get_enterprise_status` reports contracts as id and status only (`diversification.ts:440-452`), and no card lists a window, fee per hive, required hives or settlement risk. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - There is no Apiary or Pollination panel in the Market desk; the apiary lives as generic colony records in the Animals desk, with no curated action (`action-catalog.ts` has no apiary entry). - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - No neighbour attribution exists for honey or pollination. The engine has no NPC apiary supply pressure; `clearSharedMarket` models grain supply only (`runner/competitors.ts:178-207`). - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - Hive proximity is used only as a drift note in the pest triage wizard (`pest-triage-wizard.tsx:188-207`) and in apiary drift geometry (`observe-views.ts:3712-3737`); it is not shown with a honey or contract decision. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - Two Willow identities are presented without reconciliation: the 2-acre beekeeper neighbour and the 60-acre competitor, both labelled "Willow Creek Apiary". - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - No empty-state explanation for the honey channel without attribution, and no determinism or fairness note. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
- **Human decision:** the report's own Verdict is Needs core work and the ledger agrees (core-deferred); the apiary channel can read published data now, but NPC supply pressure needs a market-design decision.
