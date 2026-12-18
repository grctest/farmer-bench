# Neighbour-standing complaint farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/112-neighbour-standing-complaint-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Neighbours desk publishes per-neighbour standing and complaint counts as an explicitly "unofficial" table, with relative NAV marked as context rather than score (`src/_astro/src/components/game/neighbours-desk.tsx:407-470`), it labels food-bank donations and honours a spray-drift/water-setback language layer (`src/_astro/src/components/game/neighbours-desk.tsx:46`, `src/_astro/src/game/language.ts:157-162`), and a persisted complaint chain with standing deltas is inspectable in the chain view and History desk (`src/_astro/src/game/chain-plan.ts:469-545`, `src/_astro/src/components/game/history-desk.tsx:822-826`). What is missing is the player's core loop: a drift-risk card with wind direction, buffer gap and downwind neighbour before a pass, a complaint card with activity/date/distance/buffer and three response options, a standing board with thresholds and history, a donation receipt that says "pays no cash", and a sale-block banner naming the neighbour and remedy. Community data arrives as untyped `unknown` (`src/_elysia/app/src/protocol.ts:2743-2751`), so none of these cards can be built reliably today.

## What the prompt asks for

- See risk before spraying: wind, buffer distance, neighbour sensitivity and a drift-risk band for the pass about to be booked.
- Choose well: spray now, shift the pass, change the product or talk to the neighbour first.
- Handle complaints, each naming the activity, date and buffer and costing standing.
- Live with standing: bands gate sales, shared equipment and invitations; some outlets are blocked until a complaint is resolved.
- Donate honestly: the food-bank outlet retires a lot that cannot be sold, changes standing and mints no cash.
- Recover through a documented path that carries into next season.
- A Neighbours desk, town map with buffer rings and wind arrow, complaint inbox, donation card and sale-block banner, plus suggestion cards and journal/inbox results.
- A spray preview naming affected neighbours, buffer gap and likely standing change; a donation preview stating the bounded goodwill effect and "pays no cash".
- An in-dialog receipt with the clean pass or the complaint's cause, date and buffer and the standing band before → after.
- Warnings for wind shift, bloom/pollinators, buffer shortfall, complaint threshold, sale block and equipment access; a fully equivalent map list view.
- Standing bands as words plus icons, distances in metres, tabular money, 360 px list-view default, 44 px targets and an axe-clean desk.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic records, tool hints or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbour standing board | partial | partial | no | "Neighbour standings (unofficial)" table with band, standing and relative NAV (`src/_astro/src/components/game/neighbours-desk.tsx:407-470`) |
| Complaint count and sorting | partial | no | no | Complaints counted from record fields; standings sorted lowest first (`src/_astro/src/components/game/neighbours-desk.tsx:85-89`, `:244-257`) |
| Drift-risk card: wind, buffer, downwind neighbour | no | partial | no | No risk card; only plain-language code copy `DRIFT_RISK_EXCEEDED` / `WATER_SETBACK_VIOLATION` (`src/_astro/src/game/language.ts:157-162`) |
| Town map with buffer rings and wind arrow | no | no | no | Desk is a searchable record table with a list view, not a spatial map (`src/_astro/src/components/game/neighbours-desk.tsx:323-330`) |
| Complaint card with cause/date/distance/buffer | partial | no | no | Persisted complaint chain carries cause and standing delta only (`src/_astro/src/game/chain-plan.ts:469-522`); no distance or buffer fields |
| Complaint response: apologize/repair/dispute | partial | partial | no | Generic matching actions and a "break card" with unpublished-cost honesty (`src/_astro/src/components/game/chain-view.tsx:50-56`, `:242-284`) |
| Donation card with "pays no cash" | partial | partial | no | Food bank is named as a donation outlet (`src/_astro/src/components/game/neighbours-desk.tsx:46`); donation standing gain is parsed (`src/_astro/src/game/counterparty-plan.ts:373-397`) |
| Sale-block banner naming neighbour and remedy | no | no | no | Sale gate blocks cover withdrawal/standstill/contract/price, not neighbour standing (`src/_astro/src/game/herd-plan.ts:807-823`) |
| Shared-equipment standing gate | no | no | no | Equipment desk has no community-band block in the current tree |
| Standing history and next threshold | partial | no | no | Cause labels complaint/donation/reputation and history rows exist (`src/_astro/src/components/game/counterparty-panel.tsx:133-137`, `:152-226`) |
| Buyer standing panel | partial | no | no | "Buyer standing" panel with human band and unpublished facts (`src/_astro/src/components/game/neighbours-desk.tsx:720-745`) |
| Spray preview before commitment | no | partial | no | Action dialog previews calls, not neighbours or buffer (`src/_astro/src/components/game/action-dialog.tsx:506-555`) |
| Empty state | yes | no | no | "No neighbour or community records match." and "No standing values on record yet." (`src/_astro/src/components/game/neighbours-desk.tsx:330`, `:368`) |
| Honesty about private state | yes | no | no | Table is labelled "unofficial", relative NAV "context only, never part of the official score" (`src/_astro/src/components/game/neighbours-desk.tsx:407-410`) |

## Gaps

- The community slice is untyped: `reputation`, `neighbours` and `standing` are `unknown` (`src/_elysia/app/src/protocol.ts:2743-2751`), so the client parses free-form record fields with regexes (`src/_astro/src/components/game/neighbours-desk.tsx:85-150`) and cannot guarantee date, buffer or distance.
- No drift-risk computation is projected; the only published facts are refusal codes in `language.ts:157-162`. There is no wind direction, buffer gap or "downwind neighbour" field anywhere in the current tree.
- No town map; the desk is a searchable table (`src/_astro/src/components/game/neighbours-desk.tsx:323-405`). The prompt's list view exists but the spatial view and buffer rings do not.
- The complaint chain carries `cause` and `standingDelta` (`src/_astro/src/game/chain-plan.ts:502-522`) but no activity date, distance or applied buffer, so a compliant complaint card cannot be rendered.
- `SaleGateBlockId` has no neighbour/complaint block (`src/_astro/src/game/herd-plan.ts:807-823`), so a blocked outlet cannot name the neighbour or offer a remedy through `SaleGateBanner` (`src/_astro/src/components/game/sale-gate-banner.tsx:66-137`).
- No dedication/band gating for shared equipment or invitations is represented; the co-op appears only as a record kind (`src/_astro/src/components/game/neighbours-desk.tsx:34-46`).
- Donation is not an explicit receipt: standing gain is parsed from generic records (`src/_astro/src/game/counterparty-plan.ts:373-397`), with no "retires the lot once, pays no cash" line.
- No standing threshold or "next band" value is published, so recovery cannot be planned.
- No suggestion card for wind shifts or a complaint threshold; suggestions are generic (`src/_astro/src/islands/GameScreen.tsx:329-353`).

## Proposed UX

- Reuse the **Neighbours desk** as the hub, not a new map-only surface: keep the existing table/list as the 360 px default and add an optional spatial panel with fields, houses, school, orchard, buffer rings and a wind arrow whose text twin reads "wind 14 mph toward the orchard". The list view repeats every map fact.
- **Drift-risk card** above the spray booking: band ("high"), factors (wind direction and speed, buffer gap in metres against the label distance), downwind neighbour and affected parties, and the likely standing change labelled "likely", not settled. Reuse `StatusCard` and `LineTable` from `game-ui.tsx` and the action dialog's preview stage; disable Spray with an on-face reason "wind 18 mph toward the school - over the 10 mph limit" and offer the window planner's next favourable slot.
- **Complaint inbox/card**: plain-thread copy with sender, activity, spelled-out date, distance in metres and buffer applied; three radio responses (apologize, repair, dispute) with a repair note, and dispute requiring a map replay. End in-dialog with the complaint record and standing band before → after.
- **Standing board**: one row per neighbour/outlet with band word plus icon, short cause history from `counterpartyHistory` (`src/_astro/src/components/game/counterparty-panel.tsx:152-226`) and the next threshold when published; otherwise "next threshold not published". Label the source as unofficial.
- **Donation card**: lot and food-bank pickers, bounded goodwill effect labelled "likely", an explicit "pays no cash" line and a receipt that shows the lot retired once. Reuse Records for the retirement record.
- **Sale-block banner**: extend `SaleGateBanner` with a `neighbour-standing` block whose remedy opens the complaint card or the food bank; reuse the existing "Not checked" state when the engine does not publish a cause.
- **Shared-equipment card** on the Equipment desk with the co-op band and what would raise it; suggestions surface "Wind is shifting toward the orchard - delay the pass" and "Open complaint blocks the co-op".
- Everything reuses existing building blocks: action dialog, plan queue, suggestions, inbox, farm map/list, journal and Records. No new desk is required.

## Data and server needs

- Type the community slice in `TurnContext`/`DeskViews` (`src/_elysia/app/src/protocol.ts:2743-2751`): neighbours with label, kind, distance, band, standing and next threshold; standing aggregate with donations and intake; complaints with activity, date, distance, buffer applied, response options and standing delta.
- Publish a per-pass drift view: wind direction/speed, label buffer, proposed buffer, affected neighbours and risk band, plus a "likely standing change" estimate marked as an estimate. The engine owns drift math; the UI only displays it.
- Add a `neighbour-standing` sale-gate block id to the gate projection and a donation receipt with the retired lot id and no-cash line.
- Publish shared-equipment access band and invitation gates from the co-op slice.
- Redaction: only published standing bands appear; a neighbour's private record stays unpublished with a source label. Distances and dates are unit-bearing and tabular where numeric.
- AI cockpit: publish complaint/standing calls and their deltas with rejection codes; keep the same human-only confirm rule.

## Accessibility

- The map has a fully equivalent list view; the wind arrow carries text direction and speed. Standing bands are words plus icons, never colour alone.
- Distances are metres, dates spelled out, money tabular; complaint threads are plain text with a clear sender.
- Keyboard path: Neighbours desk → record → drift card or complaint card → response dialog → Confirm, with Escape closing and focus returning. Disabled Spray carries its reason on the control itself (`src/_astro/src/components/game/action-dialog.tsx:264`, `:427-428`).
- Reduced motion removes the wind animation and any standing-band transition; values remain (`src/_astro/src/styles/global.css:216-217`).
- At 360 px the list view is default and the buffer, risk and standing cards stack with no horizontal overflow; response radios and donate are 44 px targets.
- Axe: the Neighbours desk and complaint dialog are clean, and the wind arrow and band names match their visible words.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm sits inside a community and that spray moves with the wind.
- **Likely misconception:** that neighbours only matter after something goes wrong, or that donations buy permanent forgiveness. Standing is earned slowly and lost fast; the board must show both slopes and the bounded donation effect.
- **First success:** avoiding a complaint by shifting a pass into a better window.
- **Teaching order:** read the risk → plan the pass → handle the first complaint → donate → recover standing.
- **Safe practice:** practice mode; donations and responses are previewed and nothing is irreversible without confirmation.

## Usability risks

- **Drift is blamed on the neighbour** - prevention: the complaint names the player's activity, date and buffer; recovery: a map/list replay of the pass (`src/_astro/src/game/chain-plan.ts:469-522`).
- **A donation is assumed to mint standing forever** - prevention: the card states the bounded, "likely" effect; recovery: history shows diminishing returns (`src/_astro/src/game/counterparty-plan.ts:373-397`).
- **A neighbour's private state leaks** - prevention: only published bands appear; recovery: the "unofficial" source label explains (`src/_astro/src/components/game/neighbours-desk.tsx:407-410`).
- **A sale block looks random** - prevention: the gate names the neighbour and remedy; recovery: the complaint card links to the response (`src/_astro/src/game/language.ts:505-506` style copy).
- **Trust risk - the likely standing change reads as a settled goodwill figure** - prevention: label "likely change" before the pass and show only the band after; recovery: standing history reconciles the two.
- **Spray is disabled with no visible reason when wind is over the limit** - prevention: "wind 18 mph toward the school - over the 10 mph limit" beside the control; recovery: the window planner offers the next slot.

## Emotional experience and pacing

- **Before:** warmth toward the town and a little caution about the wind.
- **During:** care while choosing between honesty, money and goodwill.
- **After:** belonging when a relationship is repaired; regret when it is not.
- **Peak and ending:** the peak is a repaired relationship and a reopened outlet; the ending is the season standing board. Remove the feeling that the town is a faceless penalty - every complaint has a person, a place and a way back.

## Juice and feedback moments

- **Standing moves** (level 1): the neighbour row steps to its new band with a delta and a cause; reduced motion: static delta; sound: none.
- **Complaint filed** (level 2): a calm card settles on the neighbour with response options; reduced motion: static card; sound: one low note, opt-in.
- **Relationship repaired** (level 3): the standing chip warms a band and the history line closes; reduced motion: static chip; sound: a soft warm tone, opt-in.
- Decision surfaces and the spray form stay at level 1; no red flashing or weather spectacle over the form.

## Open questions

- Should neighbours be named characters with faces, or rows with standing and a line of dialogue?
- How much of the town should be simulated off-screen versus shown on the map?
- Is the food bank the right alternative outlet, or should there be a second donation path?
- Does the engine publish a per-pass drift band at all, or only a refusal code we would have to reframe?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Drift risk names the wind, the buffer gap and the neighbour downwind before a pass is booked.
- [ ] A complaint states the activity, date, distance and buffer.
- [ ] A blocked sale names the outlet and the remedy.
- [ ] A donation retires the lot once, changes standing and mints no cash.
- [ ] Standing persists into the next season and the board shows the band, not a private score.
- [ ] The food-bank outlet is visible as the documented alternative when every sale is blocked.
- [ ] No tool name, JSON or neighbour id on the desk; neighbours read "The orchard to the south".
- [ ] Every number is bounded and unit-labelled: buffer in metres, wind in mph, standing as a band word plus icon, cash tabular.
- [ ] The deal - affected neighbour, buffer gap and likely standing change - is visible before commitment; the response ends in-dialog with the complaint and standing before → after.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the sale-block banner and its remedy.

## Core dependencies (out of scope)

- Drift risk from wind, geometry and neighbour state is engine math; the UI displays its band and factors.
- Standing bands, complaint consequences, sale blocks and donation effects are engine rules.
- Shared-equipment access and the food-bank outlet are engine/catalog truth.
- The community slice is currently untyped on the wire; typing and publishing drift, buffer and complaint detail needs a server projection change.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
