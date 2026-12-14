# Neighbour nuisance complaints - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/54-nuisance-complaint-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Neighbours desk shows a roster, standing bands and complaint counts, and the counterparty panel links standing to terms, but a complaint is never a readable card: its kind, source, date and response are buried as notice text and free-text tool arguments.

## What the prompt asks for

- A neighbour roster with name, distance, sensitivity, standing band and trend, plus a map of parcels, neighbours, creek and sensitive sites.
- Each complaint as a card: kind (odour, runoff, noise, trespass, drift, water), the activity and date behind it, the evidence band, and the source pinned on the map.
- Standing that visibly moves with a cause and flows into prices, contracts and access - not a cosmetic score.
- Honest responses - acknowledge, fix, compensate, dispute - each with a cost and an effect previewed before commit.
- Spatially plausible complaints: a distant neighbour should not complain about a faint smell.
- A town that grows from one neighbour to a web with co-op, food bank and shared events.
- A season recap showing standing and what it cost or earned.
- Warnings for repeats inside the dedup window, sensitive neighbours downwind/downstream, and terms about to change.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbour roster with standing | partial | partial | no | Relationship board and standing strip `neighbours-desk.tsx:312-376`; rows show score only `neighbours-desk.tsx:171-192`; counterparty table `counterparty-panel.tsx:139-191` |
| Distance, sensitivity, trend | partial | no | no | Distance/bearing are engine fields on neighbour records `community.ts:545-560`; the desk never reads them; band is derived `counterparty-panel.tsx:139-145` |
| Complaint card with kind/source/date | no | no | no | Only a count chip and hint `neighbours-desk.tsx:238-240`, `neighbours-desk.tsx:128-133`; engine chain `community.ts:1215-1285` is not in the desk projection `observation.ts:640-646` |
| Complaint map / source pin | no | no | no | Farm board draws fields, herds and buildings only `farm-board.tsx:119-132`, `farm-board.tsx:238-289` |
| Standing feeds market terms | partial | partial | no | Buyer standing on the market desk `market-desk.tsx:701`; buyer comparison `lot-quality.ts:316-330`; community terms multiplier is observed `observe.ts:2417-2419` but never shown |
| Response with previewed cost/effect | partial | partial | no | `respond_to_complaint` is a quick action `community.ts:1748-1760`; the complaint id is free text with no picker `entity-options.ts:17-27`, and no preview beyond the generic ticket |
| Standing ledger with causes | partial | partial | no | Counterparty history lines `counterparty-panel.tsx:148-153`; donation cap is engine-side `community.ts:500-560`; no ledger of each change |
| Town web (co-op, food bank, events) | partial | partial | no | Co-op and food-bank records grouped `neighbours-desk.tsx:242-246`; donations are a tool `community.ts:1380` |
| Season standing recap | no | no | no | Recap has no community row `season-recap.ts:19-40` |

Legend: yes = first-class surface for the requirement; partial = data, a generic form or a fragment exists; no = nothing in the dashboard.

## Gaps

- `neighbours-desk.tsx` renders neighbour records as id + score rows (`neighbours-desk.tsx:171-192`); name, distance, bearing, sensitive-crop and water-body flags that the engine publishes (`community.ts:545-560`) are dropped because `records.ts` only keeps scalars and the desk never formats them.
- The complaint inbox does not exist. Complaints live in `state.notices`, which `records.ts` skips (`records.ts:20-35`), and the desk projection forwards only reputation, regulator standing and co-op (`observation.ts:640-646`); `complaintChain` (`community.ts:1215-1285`) never reaches the client.
- `respond_to_complaint` requires a `complaintId` (`community.ts:1752-1765`) that the player has no way to discover in the UI; `entity-options.ts` has no complaint source, so the field is a bare text input.
- The standing-to-terms link is asserted in prose (`counterparty-plan.ts:442-465`) but no buyer or contract line shows which term moved because of standing; the community terms multiplier is observed (`observe.ts:2417-2419`, `observe.ts:3867-3870`) and never rendered.
- No spatial view: `farm-board.tsx` has no neighbour, creek or complaint markers, and there is no list-equivalent distance/direction column in the roster.
- Donations are bounded with diminishing returns in the engine (`community.ts:500-560`) but the desk shows a single donate verb with no cap or curve.
- No season recap row for standing, donations, or complaint outcomes.

## Proposed UX

Primary flow on the Neighbours desk, ordered as a town story:

1. **Town header** - `Standing: Neutral (52/100) · 4 neighbours · 2 open complaints · terms 1.02x` with the multiplier explained as "what local buyers charge you". One chip per band, word + small bar, never colour alone.
2. **Roster rows** - each neighbour row: name, `1.2 km NE`, a sensitivity glyph (bee/flower for sensitive crop, droplet for water body), standing as a five-band word with a trend arrow, and an open-complaint count. Selecting a row opens the neighbour panel with history, not a raw field list.
3. **Complaint inbox** - one card per open complaint: kind chip (`odour`), `From: Maple Farm · 1.2 km downwind`, `Activity: manure spread on F-3 · day 84`, an evidence band (`strong / plausible / thin`) with a one-line reason, and the source pinned on the small map beside it. A repeated complaint inside the dedup window collapses into `2nd complaint this month`.
4. **Response dialog** - four verbs with a preview row each: `Acknowledge` (free, small standing gain, no fix), `Fix` (work order cost + days, full mitigation), `Compensate` (cash, bounded, may be refused for water/odour), `Dispute` (free, keeps the record, risks standing if the evidence is strong). Every row shows `Now -> after` standing and any term change; the confirm button says exactly what will settle.
5. **Standing ledger** - a chronological list with cause, amount and date, and a donations subsection showing the cap and the diminishing curve.
6. **Market terms card** - the buyer/contract lines that move with standing, each with a plain reason ("standing 52 -> local supplier surcharge 2%").

Progressive disclosure: a new player sees the roster, one complaint and the response dialog; the ledger and terms card unlock after the first response. The map is a small inset, not a full tab.

## Data and server needs

- Project `community.complaintChain` (`community.ts:1215-1285`) into `DeskViews.community` or the records stream so each complaint has id, kind, source, neighbour, day and standing delta.
- Expose neighbour fields already in the observation block - name, distance, bearing, sensitivity, water body, priced standing, donation points (`community.ts:545-560`) - as a typed roster view instead of scalars-only records.
- Surface the standing-derived terms multiplier and the buyer lines it changes (`observe.ts:2417-2419`, `observe.ts:3867-3870`).
- A `complaintId` option source in `entity-options.ts` from the complaint chain, so `respond_to_complaint` is fillable without reading JSON.
- A response preview endpoint that returns cost, standing delta and mitigation days for each verb before commit; the mitigation itself stays a work order.
- Season recap counters for standing start/end, complaints filed/resolved, and donation spend.

## Accessibility

- Standing is a word plus a bar with the number; the trend is an arrow with text (`up 4`).
- The map has a list equivalent: every neighbour row carries distance and direction, and every complaint card names its source.
- Money and standing use tabular figures with units; the multiplier is `1.02x` with a sentence.
- Reduced motion: map pins appear without bouncing and standing bars step to the new value.
- Keyboard path: roster -> neighbour panel -> complaint inbox -> response dialog -> confirm; focus returns to the complaint card.
- Glossary/tooltip entries for standing, setback, nuisance, mitigation and evidence band.

## Player mental model and learnability

- **Prerequisites:** a farm affects the people around it, neighbours can complain, and reputation changes business terms.
- **Likely misconception:** "Money solves everything." The response rows show that compensation can be refused or capped while a fix actually removes the cause.
- **First success:** resolving one complaint with a visible standing gain and one market line moving.
- **Teaching order:** roster -> one complaint -> response -> standing -> market terms -> prevention.
- **Safe practice:** practice mode with one forgiving neighbour and a response preview; early complaints carry a strong evidence band so the first choice is fair.

## Usability risks

- **A complaint feels random** - prevention: the card names the activity, day, source and evidence band; recovery: the history shows the pattern.
- **Standing is assumed cosmetic** - prevention: the town header shows the terms multiplier and the terms card names the buyer line; recovery: the market desk shows the changed quote.
- **Donations are assumed to buy standing forever** - prevention: the cap and diminishing curve are on the donate form; recovery: the ledger shows the effect curve.
- **Trust risk: a neighbour complains about something the farm did not do** - prevention: the evidence band is honest and the source is pinned; recovery: dispute with a reason and keep the record.

## Emotional experience and pacing

- **Before:** warmth and a little wariness toward the town.
- **During:** care while trading honesty, money and goodwill, with a small social sting when a complaint lands.
- **After:** belonging, or a quiet regret over the neighbour who stopped talking to you.
- **Peak and ending:** the peak is a repaired relationship; the ending is the season standing. Remove cynicism - being a good neighbour must be a viable strategy, not a donation button.

## Juice and feedback moments

- **Complaint arrives** (level 2): the card settles onto the desk with the neighbour's name and one soft rise; reduced motion: static card; sound: one soft doorbell, opt-in.
- **Standing rises after a fix** (level 2): the row steps up with the cause line `fixed: odour mitigation`; reduced motion: static delta; sound: none.
- **Relationship repaired** (level 3): the standing chip warms to Friendly and the history line closes; reduced motion: static chip; sound: a warm tone, opt-in. Milestone only.

## Open questions

- Are neighbours named characters with portraits, or rows with standing and a pin?
- How much of the town simulates off-screen, and how much should the player watch?
- Should a water complaint pull in the regulator as a separate party with its own standing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The roster shows neighbours with distance, standing and history.
- [ ] Complaints include odour, runoff, noise and trespass, each with a source and date.
- [ ] Standing changes feed at least one visible market term.
- [ ] Complaint sources are spatially plausible on the map or roster.
- [ ] Responses preview cost and standing effect before commit.
- [ ] Unpublished neighbour details stay unavailable rather than invented.

## Core dependencies (out of scope)

- The complaint taxonomy, standing math and market multipliers are engine authority (`community.ts`, `reputation.ts`); the UI presents them.
- Neighbour generation and proximity come from the world model; the UI displays them.
- Contract and price effects of standing remain engine settlement; the UI only shows the resulting terms line.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `neighbours-desk.tsx` renders neighbour records as id + score rows (`neighbours-desk.tsx:171-192`); name, distance, bearing, sensitive-crop and water-body flags that the engine publishes (`community.ts:545-560`) are dropped because `records.ts` only keeps scalars and the desk never formats them.
  - The complaint inbox does not exist. Complaints live in `state.notices`, which `records.ts` skips (`records.ts:20-35`), and the desk projection forwards only reputation, regulator standing and co-op (`observation.ts:640-646`); `complaintChain` (`community.ts:1215-1285`) never reaches the client.
  - `respond_to_complaint` requires a `complaintId` (`community.ts:1752-1765`) that the player has no way to discover in the UI; `entity-options.ts` has no complaint source, so the field is a bare text input.
  - The standing-to-terms link is asserted in prose (`counterparty-plan.ts:442-465`) but no buyer or contract line shows which term moved because of standing; the community terms multiplier is observed (`observe.ts:2417-2419`, `observe.ts:3867-3870`) and never rendered.
  - No spatial view: `farm-board.tsx` has no neighbour, creek or complaint markers, and there is no list-equivalent distance/direction column in the roster.
  - Donations are bounded with diminishing returns in the engine (`community.ts:500-560`) but the desk shows a single donate verb with no cap or curve.
  - No season recap row for standing, donations, or complaint outcomes.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the Neighbours roster still renders id+score rows (`neighbours-desk.tsx:171-192`) and `records.ts` still skips notices; complaint fields remain unprojected.
