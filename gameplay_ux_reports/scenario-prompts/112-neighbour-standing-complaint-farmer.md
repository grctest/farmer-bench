# Neighbour-standing complaint farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/112-neighbour-standing-complaint-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - standing, complaint counts and causes already appear on the Neighbours desk and the Counterparty panel, the complaint chain has its own map in History, and a spray stop publishes a drift code, but there is no drift-risk card before a pass, no complaint inbox with responses, no donation card, no sale-block banner naming the neighbour, and no standing board with bands and thresholds.

## What the prompt asks for

- See risk before spraying: wind, buffer distance, neighbour sensitivity and a drift-risk band for the pass about to be booked.
- Choose well: spray now, shift the pass, change the product, or talk to the neighbour first.
- Handle complaints: each names the activity, date and buffer, and costs standing.
- Live with standing: bands gate sales, shared equipment and invitations; some outlets are blocked until a complaint is resolved.
- Donate honestly: the food-bank outlet retires an unsellable lot, changes standing, and mints no cash.
- Recover through a documented path - mitigated drift and timely donations - that carries into next season.
- A Neighbours desk, a town map with buffer rings and a wind arrow, a complaint inbox, a donation card and a sale-block banner on the Market desk, plus suggestion cards and journal/inbox results.
- A spray preview naming the affected neighbours, the buffer gap and the likely standing change; a donation preview with the bounded goodwill effect and "pays no cash".
- An in-dialog receipt: a clean pass, or a complaint with cause, date and buffer, and the standing band before -> after; the donation receipt shows the lot retired once.
- Warnings for wind shift, bloom and pollinators, buffer shortfall, complaint threshold, sale block and equipment access.
- Never hide who complained and why, that a donation pays no cash, or that a neighbour's private state is not yours to see.
- Every refusal in the journal with a plain code and the next valid action.
- Accessibility: a map with a fully equivalent list view, wind arrow with text direction and speed, bands as words plus icons, metres and dates, plain complaint threads, reduced motion.
- Manual: community and market groups with entity pickers. AI cockpit: standing and complaint calls, their deltas, and rejected calls with codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbour list with standing | yes | partial | no | Counterparty panel rows with standing and risk badges (`counterparty-panel.tsx:98-130`); standing strip sorted lowest first (`neighbours-desk.tsx:364-384`) |
| Complaint count and causes | partial | partial | no | Counts on chips (`neighbours-desk.tsx:237-245`, `:267-272`); per-event causes and history (`counterparty-panel.tsx:217-333`) |
| Standing band, history, next threshold | partial | no | no | Band and `/100` gauge (`counterparty-panel.tsx:153-215`); no threshold or season history |
| Complaint record: activity, date, distance, buffer | partial | partial | no | Chain map over persisted notices (`history-desk.tsx:675-790`); hop rows carry cause, day, standing delta; buffer and distance are not joined |
| Complaint response options | no | partial | no | `respond_to_complaint` is a generic quick action (`neighbours-desk.tsx:259-266`, `:386-404`); no apology/repair/dispute choices |
| Drift-risk card before a pass | no | no | no | The field card prints `sprayStop.driftCode/risk/tolerance` as text (`field-desk.tsx:1051-1071`, `:1304-1318`); `get_drift_risk` exists (`community.ts:1864-1930`) and is unsurfaced |
| Wind, buffer rings, neighbour map | no | no | no | `farm-board.tsx` draws fields only; no buffer rings or wind arrow |
| Donation card with bounded goodwill and no cash | no | partial | no | `donate` tool exists (`community.ts:1380-1440`); only a one-line relationship hint, "Food bank: accepts donations." (`neighbours-desk.tsx:44-49`) |
| Sale-block banner naming neighbour and remedy | partial | partial | no | `SaleGateBanner` names blocks and remedies (`sale-gate-banner.tsx:35-97`), used at `grain-sale-wizard.tsx:157`; no neighbour source label |
| Shared equipment access by standing | no | partial | no | `share_equipment` and `return_equipment` exist (`community.ts:1160`, `:1286`) with no band display |
| Suggestion cards for wind or complaint | no | no | no | `buildSuggestions` (`suggestions.ts:100`) has no neighbour or drift branch |
| Journal line with plain code and next action | partial | partial | partial | Generic outcome banner; chain break card says no paid break action is published (`history-desk.tsx:756-780`) |
| AI cockpit standing and complaint view | no | no | no | Only the generic job list and log (`src/_astro/src/components/ai/job-list.tsx`) |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic records, forms or a fragment; no = nothing in the dashboard.

## Gaps

- No drift-risk card before a spray: the engine already returns wind speed and direction, the drift risk, a spray decision, crop neighbours, the water setback and the neighbours (`community.ts:1864-1930`), and the UI shows none of it.
- The wind and buffer information exists only as a code and two numbers on the field card (`field-desk.tsx:1304-1318`), with no neighbour named and no unit on the buffer.
- No complaint inbox: complaints live as notices and chain hops (`history-desk.tsx:675-790`) with no per-complaint card, no date/distance/buffer block and no three response options.
- No donation card: the `donate` tool's bounded-intake and no-NAV-credit rules (`community.ts:1380-1440`) are invisible, and the food bank is one hint sentence (`neighbours-desk.tsx:44-49`).
- No standing board with a band word, a short history and the next threshold; standing is a number and a gauge (`counterparty-panel.tsx:191-215`).
- The sale gate lists generic blocks but never attributes one to a neighbour or complaint, so a blocked sale reads as unrelated to the town (`sale-gate-banner.tsx:35-97`).
- Shared-equipment access is a tool, not a visible band with "what would raise it".
- No suggestion card for a wind shift or a complaint threshold, and no glossary entry for standing, drift, buffer or food bank (`glossary.ts` has none of those ids).
- The empty state does not introduce the town.

## Proposed UX

- **Neighbours desk header**: town standing as one band word plus number, open complaints, and a `Food bank` shortcut. The Counterparty panel stays as the directory, one layer down.
- **Drift-risk card** in the spray booking form, above the buffer input: "Spraying Field 4 today - wind 14 mph toward the orchard; buffer 12 m of a 30 m label; risk high". The band is a word plus a number, the neighbours are named, and the water setback is a separate line. The `get_drift_risk` result drives it; the form never recomputes wind.
- **Three choices** under the card: `Shift the pass` (opens the window picker), `Reduce the boom` (sets a larger buffer), `Talk to the neighbour` (opens the neighbour record). `Spray anyway` stays available but repeats the likely standing change.
- **Complaint inbox**: one card per complaint - what happened, when, how far, which buffer applied, and three radio options (apologize, repair with a note, dispute with map evidence). Dispute is disabled with a reason when no map evidence exists.
- **Standing board**: one row per neighbour and outlet with a band word and icon, a two-line history, and the next threshold ("42/100 - 8 more to neutral terms"). A season carry-over marker shows standing that persists.
- **Donation card**: lot picker (only unsellable lots offered, with why), food bank, bounded goodwill effect as an estimate, and an explicit "pays no cash" line. The receipt shows the lot retired once and the standing before -> after.
- **Sale-block banner** on the Market desk: the outlet, the neighbour or complaint behind it, and a `Respond` or `Donate` remedy that preloads the right card.
- **Shared-equipment card**: the co-op band, what it unlocks and what would raise it.
- **Progressive flow**: read risk -> plan pass -> handle complaint -> donate -> recover standing, with one card open at a time.
- **Empty state**: "No neighbours yet. Your first spray pass is where the town meets you."

## Data and server needs

- A `community` desk slice in `TurnContext` with neighbours (band, standing, threshold, history), complaints (activity, day, distance, buffer, evidence, response options) and the drift risk for a selected field and product. `community` is currently a small object (`protocol.ts:2360`).
- Surface `get_drift_risk` (`community.ts:1864-1930`) in the spray form, including `ignoredArgs` when the player's wind differs from the weather, so the UI cannot imply a wind it does not have.
- Expose `respond_to_complaint` costs and standing restoration (`community.ts:1748-1860`), `donate` intake limits and NAV-neutralisation (`:1380-1440`), and `share_equipment` band rules (`:1160-1280`).
- Attribute sale-gate blocks to their neighbour or complaint source, not only a generic label.
- Publish the standing band before -> after for the pass preview from the same `complaintStandingDelta` the Night settles (`community.ts:192-210`), marked as a likely change.
- Keep the neighbour's private state out: only the published band, complaint count and notice details.

## Accessibility

- The map has a fully equivalent list view; the wind arrow carries a text direction and speed ("14 mph toward the orchard, south-east").
- Standing bands are words plus icons, never colour alone; the existing tone mapping (`counterparty-panel.tsx:90-96`) is never the only carrier.
- Distances in metres, dates spelled out, cash tabular.
- Complaint threads are plain text with a clear sender.
- Reduced motion removes the wind animation; the values remain.
- At 360 px the list view is the default and the buffer, risk and standing cards stack; response radios and Donate are 44 px targets.
- Axe: the Neighbours desk and complaint card are clean, and band names match their visible words.

## Player mental model and learnability

- **Prerequisites:** a farm sits inside a community, and spray moves with the wind.
- **Likely misconception:** that neighbours only matter after something goes wrong, or that donations buy permanent forgiveness. Standing is earned slowly and lost fast; the board must show both slopes.
- **First success:** avoiding a complaint by shifting a pass into a better window.
- **Teaching order:** read the risk, plan the pass, handle the first complaint, donate, recover standing.
- **Safe practice:** practice mode; donations and responses are previewed and visible, and nothing irreversible happens without confirmation.

## Usability risks

- **Drift is blamed on the neighbour** - prevention: the complaint names your activity, date, distance and buffer; recovery: a map replay of the pass.
- **A donation is assumed to mint standing forever** - prevention: the card states the bounded effect; recovery: history shows diminishing returns.
- **A neighbour's private state leaks** - prevention: only published bands appear; recovery: the source label explains.
- **A sale block looks random** - prevention: the banner names the neighbour and the remedy; recovery: the complaint card links from it.
- **A complaint is read as a fine already paid** - prevention: show whether standing moved, cash moved, or both; recovery: the journal reconciles.
- **The spray button is disabled with no visible reason when wind is over the limit** - prevention: "wind 18 mph toward the school - over the 10 mph limit" beside the control; recovery: the window planner offers the next favourable slot.
- **The likely standing change is read as settled** - prevention: label it "likely change" before the pass and show only the board's band after; recovery: the standing history reconciles the two.

## Emotional experience and pacing

- **Before:** warmth toward the town and a little caution about the wind.
- **During:** care while choosing between honesty, money and goodwill.
- **After:** belonging when a relationship is repaired; regret when it is not.
- **Peak and ending:** the peak is a repaired relationship and a reopened outlet; the ending is the season standing board. Remove the feeling that the town is a faceless penalty - every complaint has a person, a place and a way back.

## Juice and feedback moments

- **Standing moves** (level 1): the neighbour row steps to its new band with a delta and a cause; reduced motion: static delta; sound: none.
- **Complaint filed** (level 2): a calm card settles on the neighbour with the response options; reduced motion: static card; sound: one low note, opt-in.
- **Relationship repaired** (level 3): the standing chip warms a band and the history line closes; reduced motion: static chip; sound: a soft warm tone, opt-in.

## Open questions

- Should neighbours be named characters with faces, or rows with standing and a line of dialogue?
- How much of the town should be simulated off-screen versus shown on the map?
- Is the food bank the right alternative outlet, or should there be a second donation path?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Drift risk names the wind, the buffer gap and the downwind neighbour before a pass is booked.
- [ ] A complaint states the activity, date, distance and buffer.
- [ ] A blocked sale names the outlet and the remedy.
- [ ] A donation retires the lot once, changes standing, and mints no cash.
- [ ] Standing persists into the next season and the board shows the band, not a private score.
- [ ] The food bank is visible as the documented alternative when every sale is blocked.
- [ ] No tool name, JSON or neighbour id on the desk; neighbours read "The orchard to the south".
- [ ] Every number is bounded and unit-labelled: buffer within the label in metres, wind in mph, standing as a band word plus icon, cash tabular.
- [ ] The deal is visible before commitment: affected neighbour, buffer gap and likely standing change; for a donation, the bounded effect and no cash.
- [ ] The response ends in-dialog with the complaint record and the standing before -> after.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the sale-block banner and its remedy.

## Core dependencies (out of scope)

- Drift risk from wind, geometry and neighbour state is engine math; the UI displays its band and factors.
- Standing bands, complaint consequences, sale blocks and donation effects are engine rules.
- Shared-equipment access and the food-bank outlet are engine and catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
