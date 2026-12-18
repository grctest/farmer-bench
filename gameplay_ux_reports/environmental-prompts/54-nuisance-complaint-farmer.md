# Neighbour nuisance complaints - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/54-nuisance-complaint-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the level of *standing accounting*, not at the level of *neighbours as people*. The Neighbours desk publishes a standing strip ordered lowest-first, a "Neighbour standings (unofficial)" table with kind, standing, band and relative NAV, and per-record hints that turn a score into a band word and an outlook ("Below 35, prices and terms turn against you"; "Good terms and easier negotiations") (`src/_astro/src/components/game/neighbours-desk.tsx:85-99`, `:123-153`, `:365-405`, `:407-470`). A "Standing causes" panel lists per-event complaint notices, donations and reputation reasons with signed deltas and days (`src/_astro/src/components/game/counterparty-panel.tsx:219-258`, `src/_astro/src/game/counterparty-plan.ts:345-404`), and the standing multiplier is visible in lot quotes and buyer cards (`src/_astro/src/game/lot-quality.ts:65-75,345-367`, `src/_astro/src/components/game/buyer-card.tsx:45-69`). What is missing is the complaint itself: no complaint card with kind (odour/runoff/noise/trespass), source, activity/date and evidence band; no response dialog with fix / acknowledge / compensate / dispute and previewed cost and standing effect; no map pins or distance ring; no spatial plausibility check; no in-dialog response receipt. `donate` and `trade_with_neighbour` are generic irreversible tools (`src/_astro/src/game/action-catalog.ts:2497-2513`), and the engine codes `COMMUNITY_COMPLAINT` / `COMPLAINT_RESPONDED` exist (`src/_astro/src/game/language.ts:494-496`), but there is no curated "Respond to complaint" action in the catalogue. Standing moves in a ledger; the town does not answer back.

## What the prompt asks for

- A roster with names, distance, sensitivity and standing for each household.
- Complaint cards carrying kind, activity, date, evidence band and a pinned source on the map.
- Standing changes with a named cause, flowing into prices, contracts and access.
- Four honest responses — fix, acknowledge, compensate, dispute — each with cost and standing effect previewed.
- Spatially plausible complaints: a distant neighbour should not complain about a faint smell.
- A standing ledger with causes, amounts and dates; donations bounded with diminishing returns.
- A terms card naming which buyers or contract lines move with standing and why.
- An in-dialog receipt with neighbour, response, cost, standing before → after and market term touched, plus "Next complaint".
- Work orders for mitigations (buffer strip, storage cover, quieter machine window) with crew and completion date.
- Empty state, journaled refusals and a season recap of standing cost/earnings.
- Accessibility: standing word + bar, map list equivalent, tabular figures, 360 px, 44 px, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbour roster with standing | partial | partial | partial | `src/_astro/src/components/game/neighbours-desk.tsx:365-405,407-470` lists neighbours and standing bands with relative NAV; no distance or sensitivity column. |
| Complaint count on file | partial | partial | partial | `neighbours-desk.tsx:88-89,134-139,244-246` shows "Complaints: N on file" and a Complaints chip; no individual complaint. |
| Complaint kind, source, date, evidence band | no | no | no | No complaint card exists in the client; `src/_astro/src/game/language.ts:494-496` only has result codes. |
| Complaints on a map with a distance ring | no | no | no | `neighbours-desk.tsx` has no map; `src/_astro/src/components/game/farm-board.tsx` has no neighbour pins or setback ring. |
| Standing band and multiplier | partial | partial | partial | `neighbours-desk.tsx:91-99` band/outlook; `src/_astro/src/game/lot-quality.ts:65-75,345-367` multiplier and buyer comparison. |
| Standing ledger with causes | partial | partial | partial | `src/_astro/src/components/game/counterparty-panel.tsx:219-258` "Standing causes" with day/source/kind/delta; `src/_astro/src/game/counterparty-plan.ts:367-404`. |
| Complaint chain history | partial | partial | partial | `src/_astro/src/components/game/history-desk.tsx:817-925` maps persisted complaint hops; standing debit is already settled. |
| Market terms tied to standing | partial | partial | partial | `src/_astro/src/components/game/buyer-card.tsx:45-69` shows band, score and price terms; no terms card naming the moved line at response time. |
| Four response options with preview | no | no | no | No `respond-to-complaint` action in `src/_astro/src/game/action-catalog.ts`; `donate`/`trade_with_neighbour` are generic tools (`:2497-2513`). |
| Fix as a mitigation work order | partial | partial | partial | Generic work orders desk (`src/_astro/src/components/game/work-orders-desk.tsx:222-248`) has no complaint-linked mitigation rows. |
| Donation cap and diminishing returns | no | no | no | `counterparty-plan.ts:393-404` records donation gains, but no cap or effect curve is shown. |
| In-dialog response receipt | partial | partial | partial | Shared `ToolReceipt` (`src/_astro/src/components/game/action-dialog.tsx:1043-1129`) has no standing before → after or term-touched line. |
| Named picker, no raw ids | no | partial | partial | `neighbours-desk.tsx:187,214,540` prints record ids in `font-mono`; `prefill()` (`:107-121`) keys on `_id` fields. |
| 360 px / 44 px / axe | partial | n/a | n/a | Tables wrap in `overflow-auto` (`neighbours-desk.tsx:414`); `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls. |

## Gaps

- **No complaint entity in the UI.** The desk counts complaints (`neighbours-desk.tsx:88-89`) and the history desk maps hops (`history-desk.tsx:817-925`), but no screen shows kind, activity, date, reported text or evidence band. A student cannot "hear the complaint".
- **No response dialogue.** The action catalogue has `appeal-default` and `buy-ppe` but no complaint response verb; the four choices and their previews are absent. `donate` is only listed as an irreversible tool (`action-catalog.ts:2511-2512`).
- **Standing is a score, not a relationship.** `neighbours-desk.tsx:130-139` reduces each household to `Standing: Band at N/100` plus a complaint count; there is no sensitivity, distance or reaction line.
- **The market link is two steps away.** `buyer-card.tsx:45-69` shows a price multiplier and `lot-quality.ts:65-75` shows a buyer-standing line, but nothing names the contract line a response will move before it is posted.
- **No spatial plausibility.** No desk connects a complaint source to field geometry; the farm board (`farm-board.tsx`) has no neighbour layer, so "distant neighbour, faint smell" cannot be tested or taught.
- **Raw ids on the desk.** Record ids are printed (`neighbours-desk.tsx:187,214,540`) instead of named pickers.
- **No donation cap UI.** `counterparty-plan.ts:393-404` carries `standingGain` and `amountCents`, but no remaining cap or diminishing-returns curve is rendered.
- **No season standing recap.** `src/_astro/src/game/season-recap.ts:810-816` has land/people/finance tabs but no standing cost/earnings panel.

## Proposed UX

- **Keep the Neighbours desk; make it a town, not a table.** Extend the existing roster (`neighbours-desk.tsx:407-470`) with distance, sensitivity icon + word, a standing bar + band word and a trend arrow. Add a `Source` column beside each complaint; the existing "Standing causes" panel (`counterparty-panel.tsx:219-258`) becomes the ledger with cause, amount and date.
- **Complaint inbox card.** Reuse the journal/inbox pattern (`src/_astro/src/components/game/journal-panel.tsx:635`) for one card per complaint: kind chip (odour / runoff / noise / trespass / drift / water), the activity and date, the neighbour's plain-language report, an evidence band (`strong / plausible / thin`) and four response rows. No raw id.
- **Response dialog with four honest options.** Each row shows its one-line effect on its face: *Fix* (book a mitigation work order; standing changes on completion), *Acknowledge* (cheap, small gain), *Compensate* (cash now, may be less effective than a fix), *Dispute* (no cash, record kept). The neighbour is a picker from the roster; the amount is bounded to the remaining cap, which is shown. Review restates the market term touched before posting; Confirm ends in an in-dialog receipt with neighbour, response, cost, standing before → after and term touched, plus `Next complaint`.
- **"Money does not solve a water complaint" path.** For water complaints, Compensate is disabled with "This neighbour wants the smell/runoff gone, not a payment — offer Fix", and the fix verb stays enabled. A repeated complaint inside the dedup window shows the earlier response and its effect instead of a second receipt.
- **Map + list equivalent.** Add neighbour pins, the creek, sensitive sites and a distance ring to the farm board; every pin has a named roster row (`distance`, `direction`, `source`), so the map is not the only carrier.
- **Terms card.** Beside the roster, list the buyer/contract lines that move with standing using the already-published multiplier (`lot-quality.ts:65-75`, `buyer-card.tsx:45-69`) and a plain reason ("standing 28, below the 35 threshold").
- **Work orders and season recap.** Mitigations appear in `work-orders-desk.tsx:222-248` with crew, cost and completion date; `season-recap.ts:810-816` gains a standing panel with what responses cost and earned.
- **Empty state:** "No complaints this season. Neighbours are quiet - keep manure, runoff and machines in mind."

## Data and server needs

- Project a complaint view into the community slice: `complaintId`, `neighbourId`, kind, activity, date, reported text, `evidenceBand`, `source` field/zone, `sensitivity`, `distanceM` and `dedupWindow` status. The server already keeps `standing.complaintChain` (`counterparty-plan.ts:374-386`), so the data exists behind the count.
- Publish a response preview with each option's cost, standing delta and affected buyer/contract line through `src/_elysia/app/src/sessions/preview-details.ts:20-64`; keep seed redaction (`:8,30`).
- Publish a remaining donation cap and diminishing-returns curve rather than letting the client invent a bound (`counterparty-plan.ts:393-404`).
- Publish display names for neighbours, complaints and fields so the picker never prints an id (`src/_astro/src/game/entity-options.ts:171`).
- Keep the "unofficial" honesty of the standing table (`neighbours-desk.tsx:407-410`): relative NAV stays context, never an official score.

## Accessibility

- Keyboard path: Neighbours desk → roster → complaint inbox → response dialog → Review → receipt → Next complaint; focus the first option and restore to the complaint card on close (`action-dialog.tsx:282-285`).
- Standing is a word + bar with a numeric name ("standing 28 of 100, low"); evidence band is word + icon; trend arrow has a text equivalent.
- Map pins each have a named roster row; distance in metres and money in farm currency use tabular figures.
- Reduced motion: pins appear without bouncing; the standing bar snaps; animation classes are gated by `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: roster collapses to one row per neighbour, response options stack, all ≥44 px; current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean on the desk and with the response dialog open; accessible names match visible standing words and evidence bands.
- Plain copy: add Nuisance, Setback and Evidence band to the glossary; it has Standing-adjacent terms but no complaint vocabulary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** a farm affects the people around it; neighbours complain; reputation affects business.
- **Likely misconception:** "Money solves everything." Some neighbours want the smell gone, not a cheque — the response card shows what each option actually does.
- **First success:** resolving one complaint with a visible standing gain and a named market term.
- **Teaching order:** roster → one complaint → four responses → standing causes → market terms → prevention.
- **Safe practice:** Practice mode with one mild complaint and previewed responses; the town is forgiving at the start.

## Usability risks

- **A complaint feels random** - prevention: card names activity, date and source; recovery: the history shows the pattern (`history-desk.tsx:817-925`). Today only a count is shown (`neighbours-desk.tsx:244-246`).
- **Standing assumed cosmetic** - prevention: terms card links standing to a buyer line; recovery: the market shows the change (`lot-quality.ts:65-75`).
- **Donations assumed to buy standing forever** - prevention: cap and diminishing returns shown; recovery: ledger shows the effect curve. No cap is published today (`counterparty-plan.ts:393-404`).
- **Trust risk: complaint about something the farm did not do** - prevention: honest evidence band; recovery: dispute with a reason and keep the record. No band exists now.
- **A response posted twice** - prevention: dialog disables after posting and the complaint shows its response; recovery: ledger shows one delta.
- **Disabled water-compensation with no reason** - prevention: keep Compensate listed, disabled with "wants a fix, not a payment"; recovery: the fix verb is one click away.

## Emotional experience and pacing

- **Before:** warmth and a little wariness toward the town.
- **During:** care while choosing between honesty, money and goodwill; the dialog stays quiet (level 1).
- **After:** belonging, or a quiet regret with the cause recorded.
- **Peak and ending:** the peak is a repaired relationship; the ending is the season's standing. Remove cynicism — being a good neighbour must be a viable strategy.
- Never celebrate a complaint arrival as a reward; the card is informational (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Complaint arrives** (level 2): a calm card settles on the desk with the neighbour's name; reduced motion: static card; sound: soft doorbell, opt-in.
- **Standing rises after a fix** (level 2): the row steps up with the cause line; reduced motion: static delta; sound: none.
- **Relationship repaired** (level 3, earned): the standing chip warms and the history line closes; reduced motion: static chip; sound: warm tone, opt-in.
- No celebration for a donation cap or a score band; those are ledger events (level 0-1).

## Open questions

- Should neighbours be named characters with portraits, or rows with standing — and does that change the weight of a dispute?
- How much of the town should be simulated off-screen before a complaint feels causally connected?
- Should a water complaint involve the regulator as a separate party, or stay neighbour-to-neighbour?
- Does publishing an evidence band undermine the fiction of a neighbour's subjective report?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The roster shows neighbours with distance, standing and history.
- [ ] Complaints include odour, runoff, noise and trespass, each with a source and date.
- [ ] Standing changes feed at least one visible market term.
- [ ] Complaint sources are spatially plausible on the map or roster.
- [ ] Every response option shows cost and standing effect before commit.
- [ ] Unpublished neighbour details show `NotPublished`, never invented values.
- [ ] No raw neighbour or complaint id appears; the neighbour is a picker and the amount is bounded to the cap.
- [ ] The response ends in an in-dialog receipt with standing before → after and the same complaint cannot be answered twice.
- [ ] A water complaint disables Compensate with a visible reason and offers Fix.
- [ ] At 360 px the roster and dialog stack without overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the "money does not solve a water complaint" path and asserts the fix is offered.

## Core dependencies (out of scope)

- The complaint taxonomy, standing math and market multipliers are engine authority.
- Neighbour generation and proximity come from the world model; the UI displays them and cannot assert a spatial plausibility the engine does not publish.
- Contract and price effects of standing remain engine settlement.
- Evidence bands and dedup windows are engine community rules; the UI renders them honestly or says they are unavailable.
