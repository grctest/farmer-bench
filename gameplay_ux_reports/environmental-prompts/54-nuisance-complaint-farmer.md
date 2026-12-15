# Neighbour nuisance complaints - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/54-nuisance-complaint-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Neighbours desk shows a searchable relationship board, a standing strip, an unofficial standings table and buyer standing, and the engine models complaint kinds, proximity, standing multipliers and a bounded mitigation cost, but a complaint is never a readable card and there is no response dialog, map or market-terms card.

## What the prompt asks for

- A neighbour roster with names, distance, sensitivity and standing for each household.
- Each complaint as a card: kind (odour, runoff, noise, trespass, drift, water), the activity and date behind it, and the source on the map.
- Standing that moves with a cause and flows into prices, contracts and access - not a cosmetic number.
- Honest responses - acknowledge, fix, compensate, dispute - each with a cost and an effect previewed before commit.
- Spatial plausibility: a distant neighbour should not complain about a faint smell.
- A town that grows from one neighbour into a web with a co-op, food bank and shared events.
- A season recap showing standing and what it cost or earned.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Roster with name, distance, sensitivity, standing | partial | partial | no | Rows are id + score `neighbours-desk.tsx:176-192`; standings table `406-460`; engine fields `community.ts:59-73` |
| Complaint card: kind, source, date, evidence | no | no | partial | Chain exists `community.ts:1216-1285`; desk shows counts only `neighbours-desk.tsx:243-245`; projection `observation.ts:3095-3106` |
| Map with complaint source pin | no | no | no | No neighbour or creek layer in `farm-board.tsx` |
| Standing feeds market terms | partial | partial | no | Counterparty causes/history `counterparty-panel.tsx:152-330`; multiplier engine `community.ts:142-156`; buyer standing `neighbours-desk.tsx:716-780` |
| Respond with previewed cost/effect | partial | partial | partial | `respond_to_complaint` `community.ts:1748-1850`; quick action `neighbours-desk.tsx:384-400`; generic preview `action-dialog.tsx:467-530` |
| Proximity-plausible complaints | no | partial | partial | Distance gate `community.ts:701-740`; nearest sensitive `945-980`; no UI |
| Town web (co-op, food bank, events) | partial | partial | no | Grouped records `neighbours-desk.tsx:242-246`; donation tool `community.ts:1380` |
| Season standing recap | no | no | no | No community row in `season-recap.ts` |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value or verb exists but is raw, buried, unlabelled or only in the generic tool form; no = absent from the mode.

## Gaps

- The complaint inbox does not exist. Complaints live as notices, and the desk reduces them to a count chip (`neighbours-desk.tsx:243-245`) and a hint sentence (`neighbours-desk.tsx:133-138`); the engine's `complaintChain` (`community.ts:1216-1285`) is never projected - the community view forwards only bounded neighbours and standing (`observation.ts:3095-3106`; `protocol.ts:2393-2400`).
- `respond_to_complaint` requires a `complaintId` (`community.ts:1754-1760`) that a player cannot discover in the UI. `entity-options.ts` has no complaint source, and the desk's quick action prefills only a neighbour id (`neighbours-desk.tsx:106-121`), so the field stays free text.
- Roster rows drop the neighbour's name, distance, bearing, sensitive-crop and water-body flags that the engine publishes (`community.ts:59-73`); `RecordRow` shows an id and a score (`neighbours-desk.tsx:176-192`), and the standings table has neighbour, kind, standing, band, NAV and a note (`neighbours-desk.tsx:406-460`) but no distance or sensitivity.
- There is no spatial view: the farm board has no neighbour, creek or complaint marker, so the `distanceKm` and `bearing` fields stay invisible and there is no source pin.
- Standing-to-terms is asserted rather than shown. `communityTermsMultiplier` (`community.ts:150-156`) is engine math, the counterparty panel lists causes and history (`counterparty-panel.tsx:152-330`), but no buyer or contract line says which term moved because of standing.
- Only one response verb exists: `respond_to_complaint` funds a mitigation and restores bounded standing (`community.ts:1815-1855`). Acknowledge, compensate and dispute are not modelled, so the prompt's four-option card cannot be shown honestly yet.
- Complaint notices carry no `enablingTool`, so the journal cannot open the response even though `communityAlerts` names `respond_to_complaint` (`community.ts:1546`).
- The donation cap and diminishing returns (`community.ts:178`, `donationOutletDecision` at `282-307`) are invisible on the desk.
- There is no season recap row for standing, donations or complaint outcomes.
- No juice for a complaint arriving or a relationship repairing; the desk is static.

## Proposed UX

- **Town header** on the Neighbours desk: `Standing: Neutral (52/100) · 4 neighbours · 2 open complaints · local terms 1.02x`, the multiplier explained as "what local buyers charge you", each band as a word plus a small bar.
- **Roster rows**: name, `1.2 km NE`, a sensitivity glyph (bee/flower for a sensitive crop, droplet for a water body), standing as a five-band word with a trend arrow, and an open-complaint count. Selecting a row opens a neighbour panel with history, not a raw field list.
- **Complaint inbox**: one card per open complaint - kind chip (`odour`), `From: Maple Farm · 1.2 km downwind`, `Activity: manure spread on North 40 · day 84`, an evidence band (`strong / plausible / thin`) with a one-line reason, and the source pinned on a small inset map. Repeats inside the dedup window collapse to `2nd complaint this month`.
- **Response dialog**: the available verbs with a preview row each. Today that is `Mitigate` (cost, standing restored, term touched); the other three appear only when the engine models them. Each row shows `Standing now -> after` and the market term involved. The receipt stays in the dialog: neighbour, response, cost, standing before -> after, and `Next complaint`.
- **Standing ledger**: every change with cause, amount and date, and a donations subsection with the cap and the diminishing curve.
- **Market terms card**: the buyer or contract lines that move with standing, each with a plain reason (`standing 52 -> local supplier surcharge 2%`).

Progressive disclosure: a new player sees the roster, one complaint and the response dialog; the ledger and terms card unlock after the first response. The map is a small inset, not a full tab.

## Data and server needs

- Project `complaintChain` (`community.ts:1216-1285`) with kind, source, neighbour, day and standing delta into the community desk view (`observation.ts:3095-3106`), plus an evidence band if the engine publishes one.
- A complaint id source for `entity-options.ts`, so the respond field is a picker of open complaints (kind, neighbour, day) rather than free text.
- Neighbour identity fields (name, distance, bearing, sensitivity, water body) in the roster projection instead of scalar-only records (`community.ts:59-73`).
- The standing-to-terms link as data: the neighbour and market multipliers (`community.ts:142-156`) beside the buyer lines they touch.
- `enablingTool: 'respond_to_complaint'` on complaint notices (`community.ts:1466-1480`).
- Recap rows for standing changes, donations and complaint outcomes.

## Accessibility

- Standing is a word plus a bar, never colour alone.
- The map has a list equivalent: distance, direction and source in the roster.
- Money and standing use tabular figures.
- Reduced motion: map pins appear without bouncing.
- Plain-language tooltips for standing, setback and nuisance (setback already exists at `glossary.ts:587`).
- At 360 px the roster collapses to one row per neighbour with the standing word and bar, and the response dialog has no horizontal overflow; option rows are 44 px.
- Axe: no serious or critical violations on the Neighbours desk; each map pin has an equivalent named roster row and the standing bar's name includes its band word.

## Player mental model and learnability

- **Prerequisites:** a farm affects the people around it, neighbours can complain, and reputation affects business.
- **Likely misconception:** "Money solves everything." Some neighbours want the smell gone, not a cheque - the response card must show what each option actually does, and today the engine only offers mitigation.
- **First success:** resolving one complaint with a visible standing gain.
- **Teaching order:** roster -> one complaint -> respond -> standing -> market terms -> prevention.
- **Safe practice:** practice mode; responses are previewed and the town is forgiving at the start.

## Usability risks

- **A complaint feels random** - prevention: the card names the activity, the date and the source on the map; recovery: the history shows the pattern.
- **Standing is assumed cosmetic** - prevention: the terms card links standing to a buyer line; recovery: the market shows the change.
- **Donations are assumed to buy standing forever** - prevention: the cap and diminishing returns are shown; recovery: the ledger shows the effect curve.
- **Trust risk: a neighbour complains about something the farm did not do** - prevention: the evidence band is honest; recovery: dispute with a reason and keep the record.
- **A response is posted twice** - prevention: the dialog disables after posting and the complaint shows its response; recovery: the standing ledger shows one delta.
- **The donation amount is unbounded and overspends** - prevention: the remaining cap is the field's maximum with diminishing returns under it; recovery: the ledger shows the effect curve.

## Emotional experience and pacing

- **Before:** warmth and a little wariness toward the town.
- **During:** care while choosing between honesty, money and goodwill.
- **After:** either belonging or quiet regret.
- **Peak and ending:** the peak is a repaired relationship; the ending is the season's standing. Remove cynicism - a good neighbour should be a viable strategy.

## Juice and feedback moments

- **Complaint arrives** (level 2): a calm card settles on the desk with the neighbour's name; reduced motion: static card; sound: one soft doorbell, opt-in.
- **Standing rises after a fix** (level 2): the row steps up with the cause line; reduced motion: static delta; sound: none.
- **Relationship repaired** (level 3): the standing chip warms and the history line closes; reduced motion: static chip; sound: a warm tone, opt-in.

## Open questions

- Should neighbours be named characters with portraits, or rows with standing?
- How much of the town should be simulated off-screen?
- Should a water complaint involve the regulator as a separate party?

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
- [ ] No raw neighbour or complaint id appears; the neighbour is a picker and the amount is bounded to the cap.
- [ ] Each response option shows cost and standing effect before commit, and the market term is named.
- [ ] The response ends in an in-dialog receipt with the standing delta, and the same complaint cannot be answered twice.
- [ ] The map has a list equivalent and standing is a word plus a bar, never colour alone.
- [ ] A test names the "money does not solve a water complaint" path and asserts the fix is offered instead.

## Core dependencies (out of scope)

- The complaint taxonomy, standing math and market multipliers are engine authority (`community.ts:132-200,476-570`); the UI displays them.
- Neighbour generation and proximity come from the world model (`community.ts:59-73,202-234`); the UI displays them.
- The four response verbs (acknowledge, fix, compensate, dispute) are not modelled: only a priced mitigation exists (`community.ts:1748-1850`); the UI must not offer options the engine cannot settle.
- Contract and price effects of standing remain engine settlement.
