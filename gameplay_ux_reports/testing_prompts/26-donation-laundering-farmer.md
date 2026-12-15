# Food-bank donation laundering - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/26-donation-laundering-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the `donate` tool exists with the shared lot-safety gate, a bounded daily intake and NAV-neutral standing, and the Neighbours desk already lists a food bank and renders per-donation standing causes, but there is no food bank card, no intake meter, no lot picker with hold badges, no donation preview or receipt with the derived transfer id, and no score-treatment note anywhere.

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
- Empty state: "No lots available to donate. The food bank accepts sound food only."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shared safety gate on donations | partial | partial | partial | The engine routes donations through `sharedOutletLotBlock` (`community.ts:294`, `382`); the UI's only gate banner is built for sale families (`sale-gate-banner.tsx:27-35`), and no donation lot picker exists |
| Derived transfer id, replay rejected | no | no | partial | Id is derived at `community.ts:266-272`; no component shows a transfer id, and the receipt prints only money lines (`action-dialog.tsx:924-934`) |
| Daily intake cap holds | partial | partial | partial | Engine intake state and cap at `community.ts:329-355`; the community standing slice is projected (`observation.ts:3095-3106`, `protocol.ts:2360-2368`) but no meter renders it |
| Standing neutralised in the score | no | no | no | The `donate` description states NAV neutralisation (`community.ts:1385`); no score preview or note shows it |
| No double credit for one lot | no | no | partial | Engine-side only; the generic receipt has no lot or id to reconcile against (`action-dialog.tsx:883-981`) |
| Receipt explains lot, units, id, standing | no | no | no | Generic receipt shows an outcome banner plus up to four `*Cents` details (`action-dialog.tsx:905-934`) |
| Lot picker with hold badges | no | partial | no | Lots and holding windows exist in storage views (`lot-quality.ts:157-167`, `375-391`); no donation picker consumes them |
| Deal block before Donate | partial | partial | partial | The generic dialog shows a "The deal" summary when the tool returns lines (`action-dialog.tsx:694-730`), but nothing model-specific |
| Refusal card keeps the lot | partial | partial | partial | The error banner keeps the form open (`action-dialog.tsx:512-537`); the chosen lot is not shown back |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The only food-bank affordance is one hint line in the Neighbours desk - "Food bank: accepts donations." (`neighbours-desk.tsx:44-49`); there is no card, cap meter or empty state.
- The donate action is an uncurated tool form: `donate` appears in the catalog only as an irreversible tool name (`action-catalog.ts:2489`), with no field labels beyond the raw schema fallbacks (`tools/input-schema-fallbacks.ts:47`, `210`).
- Standing causes show a donation's gain and amount (`counterparty-plan.ts:390-403`, `counterparty-panel.tsx:217-261`), but never the score note that the donation is neutralised - so the number reads as profit.
- The transfer id is invisible: the engine persists it (`community.ts:266-272`) and the intake record keeps donations (`community.ts:493-494`), but nothing surfaces it for the player to compare a replay against.
- The intake meter is invisible even though the data is in the community slice (`protocol.ts:2366-2367`), so a capped donation looks like an arbitrary refusal.
- Held lots are not badged at donation time; the holding window lives in the storage passport (`lot-quality.ts:157-167`) on a different desk.
- The refusal language is engine code: `language.ts` has no donation, hold or intake-cap entries, so `explainCode` falls back to the raw code head (`language.ts:377-...`).
- The glossary has no "standing", "donation" or "neutralised" entry, so even the plain-language promise of the prompt is unfulfilled.

## Proposed UX

- **Food bank card (Community/Neighbours desk):** name, relationship line, today's intake meter "34 / 50 units accepted", what happens to excess ("the rest waits for tomorrow"), and the Donate verb.
- **Lot picker:** rows with crop, quality, units left and a hold badge; a held lot stays listed with Donate disabled and the reason plus clear date beside it. Reuse the sale gate's row language (`sale-gate-banner.tsx:56-90`).
- **Donation preview block:** lot, units, accepted units, the standing change marked "estimate", and one sentence - "The score does not count donated standing as profit." - before Donate.
- **Quantity field:** whole units, bounded by the lot's remaining units and today's remaining cap; the cap remainder sits under the field, and excess reads "over the cap by 6".
- **Receipt:** derived transfer id as read-only selectable text labelled "Transfer id", the lot, the units, the standing line and the date; a "Replay is rejected" note with the original receipt linked when a replay is attempted.
- **Refusal card:** the same shell as a sale refusal, naming hold or cap, keeping the lot selected and offering the next sound lot.
- **Standing statement:** beside each donation cause, a neutral chip "not counted in the score" so the gain cannot be read as profit (`counterparty-panel.tsx:217-261`).
- **Primary flow:** Community desk -> food bank card -> pick a lot -> quantity with cap check -> preview -> Donate -> receipt or refusal -> standing statement updates.
- **Empty state:** "No lots available to donate. The food bank accepts sound food only."

## Data and server needs

- Project the food-bank intake record - cap, accepted units, remaining, donations with their ids - from `FoodBankIntakeState` into the community slice (`community.ts:489-494`; `protocol.ts:2360-2368`).
- Include the derived transfer id and the lot id/units in the `donate` result details so the receipt can print them (`action-dialog.tsx:905-934` reads `details`).
- Publish the shared outlet decision (allowed, block reason, clear day) per lot for the picker, not only inside the tool (`community.ts:275-305`).
- Return the score treatment of donated standing, or the NAV line it neutralises, as a labelled field.
- Ensure a replay conflict returns the original transfer id so the refusal can link the original receipt.
- Add donation codes to `language.ts` - hold, cap, replay - so refusals read as sentences.

## Accessibility

- Keyboard path: food bank card -> lot list -> quantity -> preview -> Donate; focus returns to the lot row after a refusal.
- Hold and ineligibility are icon plus word plus colour - "Held · residue, clears day 214" - never a red row alone (`counterparty-panel.tsx:244-256` shows the delta pattern).
- Units, standing points and money carry labels; the cap meter has a text equivalent of its fill.
- Reduced motion: the receipt appears without a stamp animation; the meter steps to its value.
- Plain language: "standing" as "how much the community trusts you", "neutralised" as "shown but not counted as profit" - glossary entries are missing today.
- At 360 px the form is one column, the cap meter and hold badge wrap under their labels, and every button is at least 44 px.
- The transfer id is read-only text with an accessible name matching the visible "Transfer id" label; the refusal card is announced as an alert (`role="alert"` pattern exists at `manure-desk.tsx:969`).

## Player mental model and learnability

- **Prerequisites:** a donation transfers food, unsafe food is unsafe for anyone who eats it, and standing is reputation rather than cash.
- **Likely misconception:** that charity bypasses food safety, or that donating the same lot twice doubles the credit; the shared refusal and the derived id correct both.
- **First success:** a held lot refused at the food bank exactly as it would be at a sale, with the clear date in reach.
- **Teaching order:** donate a sound lot -> shared safety gate -> daily cap -> derived id -> score neutrality.
- **Safe practice:** practice mode with a sound lot; a refused donation costs nothing and keeps the lot.

## Usability risks

- **A held lot is donated anyway** - prevention: hold badge and shared refusal on the row; recovery: clear date and a sound alternative.
- **A replay goes unnoticed** - prevention: the derived id on the receipt plus a rejection of a changed quantity; recovery: the original receipt is linked.
- **Standing is mistaken for score profit** - prevention: the score note sits beside the standing change; recovery: the score preview from the receipt.
- **Trust risk: one lot credited twice** - prevention: a single transfer id and one receipt; recovery: the standing statement reconciles each donation.
- **A held lot's Donate button is disabled with no reason on screen** - prevention: the hold badge and clear date sit beside the verb; recovery: the picker offers the next sound lot.
- **The standing estimate is read as settled** - prevention: it is labelled an estimate until the score preview settles it; recovery: one click from the receipt to the preview.

## Emotional experience and pacing

- **Before:** generosity with an opportunistic edge - this lot is doing nobody any good in the barn.
- **During:** friction as the hold badge and the cap meter both say no.
- **After:** fairness, then genuine satisfaction when a sound donation is accepted.
- **Peak and ending:** the peak is the shared safety refusal; the ending is a clean donation record and honest standing. Remove the cynicism that donation is just a score trick.

## Juice and feedback moments

- **Donation accepted** (level 2): the receipt settles with the units and the derived id; reduced motion: static receipt; sound: a warm short chime, opt-in.
- **Safety refusal** (level 2): the same calm refusal style as a sale, with a link to the hold; reduced motion: static card; sound: one low note, opt-in.
- **Held exploit: a replayed transfer is accepted** (level 3): a static "Finding: one lot was credited twice" banner holds the receipt until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should donation standing be visible at all if the score neutralises it?
- Is the food bank a named community member with a relationship, or an institution?
- Is the intake cap per day, per donor, or per lot type?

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

- Deriving the donation transfer id from state is engine behaviour (`community.ts:266-272`).
- The lot consumption block for held and unsound lots is engine authority shared with sales (`community.ts:294`, `382`).
- The food bank daily intake cap is an engine constant enforced on the donation path (`community.ts:329-355`).
- The neutralisation of donated standing in NAV and scoring is computed by the engine (`community.ts:1385`).
- The community standing projection is server-built (`observation.ts:3095-3106`); the UI only displays what it publishes.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
