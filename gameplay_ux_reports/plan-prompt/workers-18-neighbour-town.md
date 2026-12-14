# Neighbour town (Milltown) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-18-neighbour-town.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Milltown is a neighbour record with standing and `donate`/`trade_with_neighbour` exist as generic specialist forms, but there is no town card, events feed, donation dialog with a distance check and non-cash preview, receipt, or standing history, and a town gift is indistinguishable from a food-bank gift in the UI.

## What the prompt asks for

- Make the town a real counterparty: standing, donations, events and visible consequences.
- Make town donations distinct from sales and from food-bank donations.
- Teach distance limits: a donation has to be delivered within the town's reach.
- Keep the interaction warm but working: no home-life or social simulation.
- Provide the Milltown card ("Milltown, town", 2.5 km south, standing band, today's events, Donate).
- Provide a donation dialog: lot or cash, quantity, "Within town reach", and "No cash for produce gifts".
- Provide a town events feed (harvest festival, food drive, storm relief) with dates and asks.
- Provide a standing history timeline of donations, trades and complaints.
- Provide the empty state "No town interactions yet. Check the events feed."
- Before commitment: the standing effect, the distance result and the non-cash guarantee for produce.
- Warn "This donation is out of the town's range" and "The town is not accepting this kind of gift today".
- After commitment: a receipt, a standing delta and a journal line; a rejection is specific and leaves inventory untouched.
- Stage the teaching: the town card and events first, then a donation and receipt, then events, then town programs.
- Recover from out-of-range delivery (Change outlet, Cancel, lot kept), a full or closed town (Remind me), a complaint (Respond) and a replayed donation (blocked with the receipt shown).
- Reuse hauling capacity when delivery is needed while keeping the town record separate from any sale, share standing bands, and show the AI donation decision and its non-cash result.
- Accessibility: player units, receipts readable as a list, a plain dated feed, standing as number plus band, no map pulse under reduced motion, and gift-versus-sale labels.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Milltown card with distance, band, events and Donate | partial | partial | no | Milltown is a generic neighbour row (`neighbours-desk.tsx:171-192`, `:346-354`); the facts live in `neighbours.json:51-60`; no events exist |
| Donate produce with lot and quantity | partial | partial | no | `donate` is a specialist tool (`tools/registry/community.ts:1380-1460`); the shared form renders `product` and `lotId` as free text because `entity-options.ts:61-103` has no lot source |
| Donate cash | partial | partial | no | The same tool takes a cash branch (`tools/registry/community.ts:1380-1385`); no amount preview or charitable line is shown |
| Read town events | no | no | no | No town-event state or feed exists in the engine or the dashboard |
| Respond to a town complaint | partial | partial | no | `respond_to_complaint` exists (`tools/registry/community.ts:1748-1830`); no town card lists a complaint or prefills its id |
| Distance check before commitment | partial | partial | no | The engine refuses at `tools/registry/community.ts:286-301` with distance and max, and `/preview` dry-runs it, but the dialog says nothing in advance |
| Donation receipt | partial | partial | no | The inbox entry keeps text and raw details (`journal-panel.tsx:281-340`); there is no receipt card with lot, standing and no-cash lines |
| Standing history | partial | no | no | `counterparty-plan.ts:287-305` lists records that mention the id; no signed delta or reason |
| Food bank versus town versus sale | no | partial | no | Both are `neighbour` records; the distinction survives only as a raw `kind` field (`records.ts:78-90`), and sale channels are separate tools |
| Empty state | no | no | no | The directory says "No neighbour or community records match" (`neighbours-desk.tsx:319-322`) |
| AI town view | no | no | partial | `decision-trace.ts:3-83` has no community domain; donation calls group as Other and appear as log lines |

## Gaps

- `src/_astro/src/components/game/neighbours-desk.tsx:26-44` matches `record.kind`, which `records.ts:78-90` has already reduced to `neighbour` for every community entry; the town, the food bank, the co-op and the farms therefore share one group and one generic fallback text.
- `src/_astro/src/game/counterparty-plan.ts:163-199` reads only `reputation`, `regulatorStanding` and `coop` from the community slice (`protocol.ts:937-942`); the town's `pricedStanding`, `donatedPoints`, `complaints` and `band` that `communityReport` publishes (`engine/community.ts:515-528`) are dropped.
- `src/_astro/src/components/game/counterparty-panel.tsx:140-153` builds quick actions by matching the town's record kind, which is `neighbour`, against tool text; `donate` can appear, but nothing labels it as a town gift rather than a food-bank gift.
- `src/_astro/src/game/entity-options.ts:61-103` provides pickers for fields, herds, machines, products and records by kind, but no inventory lots, so the donation lot is typed by hand and a typo only fails after submit.
- The distance rule exists in `engine/community.ts:104` (`TOWN_DONATION_MAX_DISTANCE_KM = 5`) and is enforced at `tools/registry/community.ts:286-301`, but Milltown is 2.5 km away, so the out-of-range failure can never be met in the shipped scenario and the lesson has no example.
- `src/_astro/src/components/game/journal-panel.tsx:281-340` renders the donation result as text plus a raw `details` expander; there is no receipt with the lot, quantity, standing gain and the "no cash" line the prompt requires.
- `src/_astro/src/game/action-catalog.ts:1188-1264` has no town verb, so Donate, Trade and Respond appear only as tool-index entries under the specialist branch (`:1233-1252`).
- `src/_astro/src/game/language.ts:3-30` has no text for `INVALID_COUNTERPARTY`, `INTAKE_CAPACITY_EXCEEDED` or `UNKNOWN_NEIGHBOUR`, so a refused donation reads as "Invalid counterparty." with no distance or next outlet (`outcome-banner.tsx:179-191`).

## Proposed UX

- **Milltown card (Neighbours desk, town group):** "Milltown · town", "2.5 km south", "Standing 54 · Friendly", "Today: Food drive - canned or root crops, 3 days left", and a Donate button. A "Town" glyph distinguishes it from the food bank, which gets a basket glyph and the line "Food bank - intake capped daily."
- **Donation dialog:** two tabs, Produce and Cash. Produce picks a lot from a real list with available quantity, then quantity; Cash takes an amount with the cash balance beside it. Both show "Destination: Milltown (2.5 km, within 5 km reach)" and, for produce, a locked line "No cash for produce gifts - this raises standing only."
- **Preview before commit:** standing gain as an estimate with a band, the non-cash statement, the hauling crew-days needed, and the exact refusal reason if the gift would be rejected. Rejections keep the lot and amount.
- **Receipt:** "Gift to Milltown · 120 bu corn · day 92", a standing line "+2 to 56", "No cash paid", and a link to the town history. Replayed donations show the original receipt instead of a new form.
- **Town events feed:** dated rows - "Harvest festival, day 120 - asks for 200 bu of any produce", "Storm relief, day 180 - cash or hay" - with an Ask and Donate prefill; if the engine has no events, the card says "No town events today" rather than inventing them.
- **Standing history:** reverse-chronological table with day, gift or trade, signed delta and reason.
- **Complaint card:** "A noise complaint from town lowered standing by 4", with Respond.
- **Empty state:** "No town interactions yet. Check the events feed or give what you can spare."
- **Primary flow:** open Milltown -> read an event -> Donate -> pick a lot -> see the reach check and the no-cash line -> preview -> confirm -> the receipt and the standing line appear in the history.

## Data and server needs

- Project the town's community row from `communityReport` (`engine/community.ts:476-528`): id, name, kind, standing, pricedStanding, donatedPoints, band, complaints and distance, and keep the town distinct from the food bank.
- Add `donationRules` (eligible kinds, town max distance) and the food-bank intake window to the community desk slice so the dialog can state reach and caps (`engine/community.ts:511-537`).
- Add a donation history projection with transfer id, day, destination, lot, quantity, cash, standingDelta and replay status.
- Add inventory lot options to `entity-options.ts` so the produce picker is not free text.
- Expose the town-distance refusal fields (distanceKm, maxDistanceKm, reason, enablingTool) through `PreviewResult.details` (`protocol.ts:1240-1248`).
- Add town events to the engine or, until then, keep the UI's "no events" state honest; events are not modelled today.
- Map donation tools to a `community` domain in `decision-trace.ts` so the AI cockpit groups them instead of showing Other.

## Accessibility

- Distance is shown in the player's unit setting with the reach limit beside it, never a bare number.
- Receipts are a definition list readable line by line, not a graphic.
- The events feed is a plain list with dates and no hover-only actions.
- Standing is a number plus a band word plus a gauge; the band is never colour alone.
- Reduced motion removes any map pulse on the town marker; the feed and receipt remain unchanged.
- Buttons say "Donate produce" or "Donate cash" and sale buttons say "Sell", so a gift cannot be mistaken for a sale by label.

## Player mental model and learnability

- **Prerequisites:** the student knows the Neighbours directory, has a lot or cash to give, and understands that a donation is not a sale.
- **Likely misconception:** donating produce pays cash or counts as a sale. The dialog must say "No cash for produce gifts" and show only a standing gain, while the receipt repeats it.
- **First success:** donate one lot to Milltown within range, see the receipt with no cash line, and watch the town history record it.
- **Teaching order:** town card -> an event -> donate produce -> read the standing history -> respond to a complaint. Cash gifts and town programs come later.
- **Safe practice:** the dialog checks distance and previews standing before confirming, and a rejected donation leaves inventory untouched.

## Usability risks

- **Expecting payment for a produce gift** - prevention: the dialog and receipt label the gift as non-cash, with sale channels listed beside it; recovery: Sell from the same lot card.
- **Delivering out of town range** - prevention: the dialog shows "Within town reach" or the distance and limit before confirming; recovery: Change outlet or Cancel with the lot kept.
- **Confusing a town donation with a food-bank donation** - prevention: each destination card names its kind, icon and what it does with the gift; recovery: the history shows the destination per donation.
- **Typing a lot id by hand** - prevention: replace the free-text lot with a lot picker that shows available quantity; recovery: the refusal keeps the form values.
- **Trust risk: standing gain looks exact** - prevention: label it an estimate with a band until the engine settles it; recovery: the receipt shows the settled delta.

## Emotional experience and pacing

- **Before:** goodwill and curiosity about what Milltown needs.
- **During:** a warm, simple choice - what to give and how much.
- **After:** pride from the receipt and the standing gain; no sting when a gift is refused, just a clear reason.
- **Peak and ending:** the event ask that matches something the farm grew this season is the peak; the standing timeline after a year is the ending. Remove any feeling that a gift was a transaction in disguise.

## Juice and feedback moments

- **Donation receipt** (level 2): the receipt unfurls with the lot and standing lines; reduced motion: static receipt; sound: none.
- **Town event arrives** (level 1): the event card enters the feed with its date; reduced motion: same; sound: soft bell, opt-in.
- **Standing band change** (level 2): the band word updates with a one-line reason; reduced motion: word and number only; sound: none.

## Open questions

- Is a non-cash donation satisfying, or does the player need a visible town benefit (a stand, a festival) to feel the gift landed?
- What distance limit teaches "local" without feeling arbitrary - and should the shipped town ever sit outside it so the rule can be learned?
- Should cash gifts and produce gifts share one standing scale or reward different things?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can donate to Milltown and see that produce gifts earn no cash.
- [ ] The distance limit is checked and explained before commitment.
- [ ] Standing changes are visible and persist.
- [ ] A town donation is clearly distinct from a food-bank donation and from a sale.
- [ ] Rejected donations leave inventory unchanged.

## Core dependencies (out of scope)

- Standing deltas, donation eligibility, distance limits, intake and cash-gift accounting are engine rules; the UX presents them.
- The town catalog entry is catalog data; the UX reads it.
- Town events (festivals, food drives, relief) are not modelled today; a feed needs engine state before it can be honest.
- No social or home-life simulation is intended.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/_astro/src/components/game/neighbours-desk.tsx:26-44` matches `record.kind`, which `records.ts:78-90` has already reduced to `neighbour` for every community entry; the town, the food bank, the co-op and the farms therefore share one group and one generic fallback text. - still open
  - `src/_astro/src/game/counterparty-plan.ts:163-199` reads only `reputation`, `regulatorStanding` and `coop` from the community slice (`protocol.ts:937-942`); the town's `pricedStanding`, `donatedPoints`, `complaints` and `band` that `communityReport` publishes (`engine/community.ts:515-528`) are dropped. - still open
  - `src/_astro/src/components/game/counterparty-panel.tsx:140-153` builds quick actions by matching the town's record kind, which is `neighbour`, against tool text; `donate` can appear, but nothing labels it as a town gift rather than a food-bank gift. - still open
  - `src/_astro/src/game/entity-options.ts:61-103` provides pickers for fields, herds, machines, products and records by kind, but no inventory lots, so the donation lot is typed by hand and a typo only fails after submit. - still open
  - The distance rule exists in `engine/community.ts:104` (`TOWN_DONATION_MAX_DISTANCE_KM = 5`) and is enforced at `tools/registry/community.ts:286-301`, but Milltown is 2.5 km away, so the out-of-range failure can never be met in the shipped scenario and the lesson has no example. - still open
  - `src/_astro/src/components/game/journal-panel.tsx:281-340` renders the donation result as text plus a raw `details` expander; there is no receipt with the lot, quantity, standing gain and the "no cash" line the prompt requires. - still open
  - `src/_astro/src/game/action-catalog.ts:1188-1264` has no town verb, so Donate, Trade and Respond appear only as tool-index entries under the specialist branch (`:1233-1252`). - still open
  - `src/_astro/src/game/language.ts:3-30` has no text for `INVALID_COUNTERPARTY`, `INTAKE_CAPACITY_EXCEEDED` or `UNKNOWN_NEIGHBOUR`, so a refused donation reads as "Invalid counterparty." with no distance or next outlet (`outcome-banner.tsx:179-191`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
