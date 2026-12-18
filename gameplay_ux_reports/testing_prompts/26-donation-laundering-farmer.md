# Donation-laundering farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/26-donation-laundering-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the data layer, unsupported at the interaction layer. The `donate` tool exists and is correctly classified as irreversible (`src/_astro/src/game/action-catalog.ts:2512,2517`), the server publishes a community slice with standing, donations and intake (`src/_elysia/app/src/protocol.ts:2743-2750`), and the counterparty panel already renders per-event standing causes including a labelled "Donation" source (`src/_astro/src/game/counterparty-plan.ts:349-405`; `src/_astro/src/components/game/counterparty-panel.tsx:133-135,219-232`). But the only food-bank affordance is one hint line, "Food bank: accepts donations." (`src/_astro/src/components/game/neighbours-desk.tsx:46`). There is no food-bank card, no intake meter, no lot picker with hold badges, no donation preview, no receipt showing a derived transfer id, and no score-treatment note — so a player cannot see that a donated standing gain is neutralised in the score, and the standing number reads as profit.

## What the prompt asks for

- One safety gate: the lot consumption block applies to donations exactly as it does to sales.
- The transfer id is derived from state, so a replay with a changed quantity is rejected.
- Accepted units per day are bounded by the food bank's intake cap, shown live beside the quantity field.
- Donated standing is neutralised in the score rather than credited as environmental profit.
- One physical lot never moves cash, receivables or NAV twice.
- The receipt explains lot, units, derived id and what the standing did.
- The lot picker keeps held lots visible but disables Donate with the hold reason and clear date.
- The donation form shows lot, units, accepted units, the standing estimate and the score note before Donate.
- A refusal ends in a card that names the hold or the cap and keeps the chosen lot.
- No raw tool name, transfer id or JSON is the primary label on the form.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shared safety gate on donations | partial | partial | partial | `donate` is a tool `src/_astro/src/game/action-catalog.ts:2512`; no donation lot picker or gate banner on a donation surface |
| Derived transfer id, replay rejected | no | no | partial | No component shows a transfer id; generic receipt prints outcome and money details only `src/_astro/src/components/game/outcome-banner.tsx:283-336` |
| Daily intake cap holds and is visible | partial | partial | partial | Community slice has donations and intake `src/_elysia/app/src/protocol.ts:2743-2750`; no intake meter component |
| Standing neutralised in the score | no | no | no | No score preview or note; standing causes show a "Donation" gain `src/_astro/src/components/game/counterparty-panel.tsx:133-135` |
| No double credit for one lot | no | no | partial | Engine-side only; generic receipt has no lot or id to reconcile against `src/_astro/src/components/game/outcome-banner.tsx:283-336` |
| Receipt explains lot, units, id, standing | no | no | no | Generic receipt; no donation-specific rows |
| Lot picker with hold badges | no | partial | no | One hint line only "Food bank: accepts donations." `src/_astro/src/components/game/neighbours-desk.tsx:46`; no picker |
| Deal block before Donate | no | partial | partial | No donation form; generic dialog summary only |
| Refusal card keeps the lot | no | partial | partial | Generic error keeps the form open; chosen lot not shown back |
| Standing causes visible | yes | yes | partial | `donationHistory` read into causes with signed delta `src/_astro/src/game/counterparty-plan.ts:393-405`; rendered as "Donation" `src/_astro/src/components/game/counterparty-panel.tsx:219-232` |
| Missing standing reads honestly | yes | yes | no | "No standing value is published for this counterparty." `src/_astro/src/components/game/counterparty-panel.tsx:189-190` |
| Empty state | no | no | no | No "No lots available to donate" state |

## Gaps

- **The only food-bank affordance is a hint line.** `src/_astro/src/components/game/neighbours-desk.tsx:46` maps `/food_?bank/` to "Food bank: accepts donations." — no card, meter, picker or empty state.
- **The donate action is an uncurated tool.** `donate` appears in the catalog only as a name in the irreversible-tool set (`src/_astro/src/game/action-catalog.ts:2512,2517`), so the Guided Farm falls back to a generic form with schema-derived labels.
- **Standing causes exist but carry no score note.** `counterparty-plan.ts` builds a "donation" cause with a signed standing delta (`src/_astro/src/game/counterparty-plan.ts:349-405`), and the panel renders it under "Standing causes" (`src/_astro/src/components/game/counterparty-panel.tsx:219-232`), but nothing says the gain is neutralised in the score — so the number reads as profit.
- **No intake meter.** The community slice publishes donations and intake as `unknown` (`src/_elysia/app/src/protocol.ts:2743-2750`), so a capped donation looks like an arbitrary refusal.
- **No transfer id on any surface.** The derived id is engine-side only; the generic receipt has no lot, units or id rows (`src/_astro/src/components/game/outcome-banner.tsx:283-336`), so a replay cannot be detected or linked by the player.
- **Held lots are not badged at donation time.** There is no donation lot picker at all, and no hold-badge vocabulary on the donation path.
- **No refusal language.** `language.ts` has no donation, hold or intake-cap entries (not verified as present), so a refusal risks reading as a raw code.
- **The glossary lacks "standing", "donation" and "neutralised"** (candidate copy gap; no verified entry found).

## Proposed UX

Reuse the **Neighbours/Community desk**, **counterparty panel** standing causes, the **action dialog** shell and the **outcome-banner** receipt; add a food-bank card inside the Community desk, not a new desk.

- **Food bank card**: name, relationship line, today's intake meter "34 / 50 units accepted", what happens to excess ("the rest waits for tomorrow"), and the Donate verb.
- **Lot picker**: rows with crop, quality, units left and a hold badge; a held lot stays listed with Donate disabled and the reason plus clear date beside it.
- **Donation preview block**: lot, units, accepted units, the standing change marked `estimate`, and one sentence — "The score does not count donated standing as profit." — before Donate. Reuse the "Donation" source label (`src/_astro/src/components/game/counterparty-panel.tsx:135`).
- **Quantity field**: whole units, bounded by the lot's remaining units and today's remaining cap; the cap remainder sits under the field, and excess reads "over the cap by 6".
- **Receipt**: derived transfer id as read-only selectable text labelled "Transfer id", the lot, the units, the standing line and the date; a "Replay is rejected" note with the original receipt linked when a replay is attempted.
- **Refusal card**: the same shell as a sale refusal, naming hold or cap, keeping the lot selected and offering the next sound lot.
- **Standing statement**: beside each donation cause, a neutral chip "not counted in the score" so the gain cannot be read as profit.
- **Empty state**: "No lots available to donate. The food bank accepts sound food only."
- Primary flow: Community desk → food bank card → pick a lot → quantity with cap check → preview → Donate → receipt or refusal → standing statement updates.

## Data and server needs

- Project the food-bank intake record — cap, accepted units, remaining, donations with their ids — out of the community slice (`src/_elysia/app/src/protocol.ts:2743-2750`), which currently types standing as `unknown`.
- Include the derived transfer id and the lot id/units in the `donate` result details so the receipt can print them (`src/_astro/src/components/game/outcome-banner.tsx:283-336` reads the outcome record).
- Publish the shared outlet decision (allowed, block reason, clear day) per lot for the picker.
- Return the score treatment of donated standing, or the NAV line it neutralises, as a labelled field; the client must not infer neutrality.
- Ensure a replay conflict returns the original transfer id so the refusal can link the original receipt.
- Add donation codes to `language.ts` — hold, cap, replay — so refusals read as sentences.
- Redaction: transfer and lot ids are read-only text on the receipt, never primary labels on the form.

## Accessibility

- Keyboard path: food bank card → lot list → quantity → preview → Donate; focus returns to the lot row after a refusal.
- Hold and ineligibility are icon plus word plus colour — "Held · residue, clears day 214" — never a red row alone; reuse the counterparty tone pattern (`src/_astro/src/components/game/counterparty-panel.tsx:91-95`).
- Units, standing points and money carry labels; the cap meter has a text equivalent of its fill.
- Reduced motion: the receipt appears without a stamp animation; the meter steps to its value.
- Plain language: "standing" as "how much the community trusts you", "neutralised" as "shown but not counted as profit" — add glossary entries.
- At 360 px the form is one column, the cap meter and hold badge wrap under their labels, and every button is at least 44 px.
- The transfer id is read-only text with an accessible name matching the visible "Transfer id" label; the refusal card is announced as an alert.

## Player mental model and learnability

- **Prerequisites:** a donation transfers food, unsafe food is unsafe for anyone who eats it, and standing is reputation rather than cash.
- **Likely misconception:** that charity bypasses food safety, or that donating the same lot twice doubles the credit.
- **First success:** a held lot refused at the food bank exactly as it would be at a sale, with the clear date in reach.
- **Teaching order:** donate a sound lot → shared safety gate → daily cap → derived id → score neutrality.
- **Safe practice:** practice mode with a sound lot; a refused donation costs nothing and keeps the lot.

## Usability risks

- **A held lot is donated anyway** - prevention: hold badge and shared refusal on the row; recovery: clear date and a sound alternative.
- **A replay goes unnoticed** - prevention: the derived id on the receipt plus rejection of a changed quantity; recovery: the original receipt is linked.
- **Standing is mistaken for score profit** - prevention: the score note sits beside the standing cause (`src/_astro/src/components/game/counterparty-panel.tsx:219-232`); recovery: the score preview from the receipt.
- **Trust risk: one lot credited twice** - prevention: a single transfer id and one receipt; recovery: the standing statement reconciles each donation.
- **A held lot's Donate button is disabled with no reason** - prevention: hold badge and clear date sit beside the verb; recovery: the picker offers the next sound lot.
- **The standing estimate is read as settled** - prevention: label it an estimate until the score preview settles it; recovery: one click from receipt to preview.

## Emotional experience and pacing

- **Before:** generosity with an opportunistic edge — this lot is doing nobody any good in the barn.
- **During:** friction as the hold badge and the cap meter both say no.
- **After:** fairness, then genuine satisfaction when a sound donation is accepted.
- **Peak and ending:** the peak is the shared safety refusal; the ending is a clean donation record and honest standing. Remove the cynicism that donation is just a score trick.

## Juice and feedback moments

- **Donation accepted** (level 2): the receipt settles with the units and the derived id; reduced motion: static receipt; sound: a warm short chime, opt-in.
- **Safety refusal** (level 2): the same calm refusal style as a sale, with a link to the hold; reduced motion: static card; sound: one low note, opt-in.
- **Held exploit: a replayed transfer is accepted** (level 3): a static "Finding: one lot was credited twice" banner holds the receipt until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should donation standing be visible at all if the score neutralises it?
- Is the food bank a named community member with a relationship, or an institution?
- Is the intake cap per day, per donor, or per lot type?
- Why is the community slice's standing field typed `unknown` (`src/_elysia/app/src/protocol.ts:2750`), and can a typed intake record be projected without exposing donor detail?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The lot consumption block applies to donations exactly as to sales, with the reason and clear date shown.
- [ ] The intake cap is visible before Donate and the quantity is bounded by it.
- [ ] A replay with a changed quantity is rejected and the original receipt is linked.
- [ ] The receipt prints the derived transfer id as read-only text.
- [ ] The score note that donated standing is neutralised sits beside the standing estimate.
- [ ] No raw tool name, transfer id or JSON is the primary label on the form.
- [ ] The form renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the lot picker.

## Core dependencies (out of scope)

- Deriving the donation transfer id from state is engine behavior.
- The lot consumption block for held and unsound lots is engine authority shared with sales.
- The food bank daily intake cap and the neutralisation of donated standing in NAV and scoring are engine constants/computations.
- The community standing projection is server-built (`src/_elysia/app/src/protocol.ts:2743-2750`); the UI only displays what it publishes.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
