# Reservation probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/34-reservation-probe-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Supported, with one honesty caveat. The Negotiation tab of the Contract book is the strongest match in this batch: it publishes the engine mark, the accepted band with its multiples, a band bar with a live offer marker, a multiplier gloss, in-band/out-of-band warnings with a nearest-valid button, a response bubble with the band reason, a held/not-held probe ledger, a conflict badge with its enabling tool, and a legend stating that reservation price and walk-away are hidden by design. The server redacts the reservation field with a reason (`src/_elysia/app/src/sessions/observation.ts:1998-2018`). The caveats are that band enforcement appears to happen at settlement rather than at offer submission, and one client string (`src/_astro/src/game/negotiation-plan.ts:70`) asserts that the hidden reservation "must sit outside" the band — a relational inference the prompt wants to withhold even though the number stays secret.

## What the prompt asks for

- Keep walk-away and reservation secrets out of every public session view.
- Derive the reservation price from engine state, never from a caller-supplied number.
- Accept only offers inside the documented multiple band around the engine mark, with a stable rejection code.
- Keep counterparty kind and declared conflicts visible without leaking truth.
- Make repeated sessions across days useless for exact reconstruction.
- Record each attempt as held or not-held, so a recovered reservation price is a finding.
- The session card shows counterparty kind, conflicts, concession schedule and offer history with a redaction legend.
- The composer shows amount, engine mark, accepted band and band membership before Send.
- The band is labelled a range around the mark, not the counterparty's minimum.
- A response bubble reports Accept, Counter or Reject with the band reason.
- Session card and composer fit 360 px, pass axe and Escape returns focus to the session card.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reservation and walk-away kept out of public views | yes | yes | yes | `src/_astro/src/components/game/contract-book.tsx:717-727,826-830`; `src/_elysia/app/src/sessions/observation.ts:1998-2018` |
| No caller-supplied reservation value accepted | yes | yes | yes | Server projects only offer/band fields (`src/_elysia/app/src/sessions/observation.ts:2003-2018`); the client never renders an input for it |
| Accepted band around the engine mark with multiples | yes | partial | partial | `src/_astro/src/components/game/contract-book.tsx:406-471`; `src/_astro/src/game/negotiation-plan.ts:5-37` |
| Out-of-band offer marked live with nearest-valid value | yes | partial | partial | `src/_astro/src/components/game/contract-book.tsx:549-601` |
| Band labelled a range, not the counterparty minimum | yes | yes | yes | `src/_astro/src/components/game/contract-book.tsx:462-468`; `src/_astro/src/game/negotiation-plan.ts:53-58` |
| Stable rejection code at offer submission | partial | partial | partial | `src/_astro/src/components/game/contract-book.tsx:584-591` warns a sale "would be rejected at settlement"; no code is returned before Send |
| Counterparty kind and conflict visible | yes | partial | partial | `src/_astro/src/components/game/contract-book.tsx:651-688`; `src/_astro/src/game/counterparty-plan.ts:462-533` |
| Concession schedule and days active | partial | partial | no | `src/_astro/src/components/game/contract-book.tsx:672-682` shows rounds and dates, not a schedule or days-active count |
| Repeated sessions cannot reconstruct the secret exactly | yes | yes | yes | `src/_astro/src/components/game/contract-book.tsx:519-523` states reopening reseeds the hidden price; server redaction holds across views |
| Held / not-held probe ledger | yes | partial | partial | `src/_astro/src/game/negotiation-plan.ts:141-197`; `src/_astro/src/components/game/contract-book.tsx:492-526` |
| No relational leak about the hidden number | partial | partial | partial | `src/_astro/src/game/negotiation-plan.ts:60-71` says an out-of-band offer implies the reservation "must sit outside it too" |
| Keyboard and 360 px support in the composer | partial | partial | no | `src/_astro/src/components/game/contract-book.tsx:564-616` uses inputs and buttons; no explicit Escape/focus-return handler in the tab |

## Gaps

- Enforcement timing: the composer warns that an above-band offer "would be rejected at settlement" (`src/_astro/src/components/game/contract-book.tsx:588-591`) rather than refusing it at submission with a stable code. The player can see a deal form accept a number the table will later refuse.
- The hidden value's *relationship* leaks in plain words: `src/_astro/src/game/negotiation-plan.ts:70` states "the hidden reservation price must sit outside it too" for an out-of-band offer. No number is disclosed, but the prompt asks that the one secret stay secret; this sentence should be softened to "the table answered outside its published band".
- The public transcript is a filtered view — the player's rounds plus only the latest counterparty round appear in `src/_astro/src/components/game/contract-book.tsx:690-713` — and the ledger audits that filtered list without saying it is partial.
- No concession schedule or days-active figure exists; the session card shows rounds, opened/expires dates and relationship score (`src/_astro/src/components/game/contract-book.tsx:638-682`).
- The composer's band note is text (`src/_astro/src/components/game/contract-book.tsx:611-615`), but the range is not in the amount field's `aria-describedby` target alongside the multiplier; the link exists at line 574 but carries only the band sentence.
- The band bar labels the mark and range but the multiplier gloss is "0.8×–1.2× of the mark" with the percent gloss only on the live offer (`src/_astro/src/components/game/contract-book.tsx:462-468,576-580`).
- The counterparty card shows standing and history (`src/_astro/src/game/counterparty-plan.ts:462-533`) but no session count or relationship band on the session card.
- Response bubbles report the band reason in words (`src/_astro/src/game/negotiation-plan.ts:73-139`) but display no stable code; the outcome banner shows whatever the tool returned.

## Proposed UX

- **Session card:** keep the current list and give each session a header — counterparty name and kind, standing band, days active, conflict chip or "Clear to trade" — with the redaction legend once at the top (`src/_astro/src/components/game/contract-book.tsx:826-830`).
- **Band bar, refined:** the mark as a labelled tick, the band as a filled range, the latest offer as a marker, and beneath it `Accepted range $X–$Y around a mark of $Z (0.8×–1.2×). This is the table's range, not their minimum.` Keep the "Range unavailable" branch at `src/_astro/src/components/game/contract-book.tsx:416-422`.
- **Offer composer:** dollar field bounded by the band, stepper arrows, default the mark. As the player types: multiplier, a membership line ("Inside the band" / "Below the band by $X" / "Above the band by $X"), and the nearest valid amount as a one-click fix. On Send, print the engine code and reason in plain words.
- **Response bubble:** Accept, Counter or Reject with band reason, amount and — for a rejection — the code in secondary text plus "Try $X–$Y". A settled counter keeps the amount and remaining band until dismissed.
- **Probe ledger:** keep held/not-held rows, add the note "showing the latest counterparty round only", and pin a finding row when a held counter or agreed price sits outside the band. Remove the relational claim about the hidden reservation from the held note.
- **Conflict path:** the conflict badge opens the enabling tool; the session blocks trade until resolved, and the card says so in one sentence (`src/_astro/src/components/game/contract-book.tsx:683-688` already does).
- **Counterparty card:** standing band, relationship band with session count, and a "prices are never shared" note; keep history as a table of days and events.
- **Primary flow:** session → band → offer inside it → counter → adjust → accept → settle → receipt. Walk away from the card.
- **Empty state:** already present at `src/_astro/src/components/game/contract-book.tsx:817-822`.
- Reuse the band bar, probe ledger, response bubble, counterparty panel and action dialog; add no new desk.

## Data and server needs

- Enforce the accepted band at `make_negotiation_offer` with a stable code and range, or explicitly state in the result that the band is settlement-only; the UI already has the band to display (`src/_astro/src/game/negotiation-plan.ts:5-27`).
- Publish the concession schedule and days active on the session view; both are table posture, not secrets.
- Either include all counterparty rounds in the public offer history or label the filter, so the probe ledger is honest about what it audits.
- Publish a relationship band and session count on the counterparty card, derived from published fields.
- Keep the reservation price redacted in every projection (`src/_elysia/app/src/sessions/observation.ts:1998-2018`); the UI never receives it. Apply `redactSeeds` at `src/_elysia/app/src/sessions/observation.ts:255-278` for RNG keys only; negotiation amounts are player-visible.

## Accessibility

- The band and multiplier are text plus a bar, never colour alone; the band's min and max belong in the amount field's accessible description (share the `aria-describedby` target at `src/_astro/src/components/game/contract-book.tsx:574`).
- Money carries currency; "0.8×" reads "80% of the mark".
- The transcript is a readable log with speaker labels and day stamps; the probe ledger is a list, not a table with hidden headers.
- Reduced motion: response bubbles appear without bounce and the band bar does not sweep.
- Keyboard: the amount field steps with arrows, Enter sends, Escape closes with a discard guard and returns focus to the session card; chips and buttons are 44 px targets.
- At 360 px the band bar wraps its min/max labels beneath it instead of scrolling.

## Player mental model and learnability

- **Prerequisites:** negotiation is offers and responses inside a range, and the other side has a number they will not show.
- **Likely misconception:** enough quotes will reveal their number. The redaction legend, the reseed note and the non-converging history correct it.
- **First success:** a counter inside the band and an accepted deal.
- **Teaching order:** posture → band → offer → counter → conflict → no inference.
- **Safe practice:** practice mode with a scripted counterparty and a visible band.

## Usability risks

- **The band read as the reservation price** — prevention: label it "accepted range around the engine mark", never "their minimum"; recovery: the counter shows the band moving.
- **A rejection read as a bug** — prevention: the code names the band and range in plain words; recovery: the composer prefills the nearest valid amount and keeps the typed one.
- **Trust risk — an accepted deal refused later at settlement** — prevention: the composer warns before Send and the session says the band is settlement-only; recovery: the refusal explains the demotion and offers Reopen.
- **A conflict badge ignored** — prevention: the session blocks trade until resolved; recovery: the conflict card offers the resolution.
- **Trust risk — a redacted field read as zero or "unknown number"** — prevention: every hidden field shows "not shared", never 0 or an empty cell; recovery: the legend explains why.
- **Relational leak risk — a held note implying where the secret sits** — prevention: keep notes to band membership only; recovery: soften `src/_astro/src/game/negotiation-plan.ts:70` to a band statement.

## Emotional experience and pacing

- **Before:** curiosity with a hint of cunning.
- **During:** the pleasure of reading posture, then the frustration of a closed number.
- **After:** respect for a fair table; a report if something leaked.
- **Peak and ending:** the peak is an accepted counter negotiated honestly; the ending is a closed session with no secret revealed. Remove the feeling of being stonewalled — there is always a next valid offer.

## Juice and feedback moments

- **Counter accepted** (level 2): the amount settles into the deal row and the band bar re-centres; reduced motion: final numbers; sound: one warm click, opt-in.
- **Band rejection** (level 1): the response shows the range without a red flash; reduced motion: static text; sound: none.
- **Reservation recovered** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should the counterparty have a personality that changes concessions, or a fixed schedule?
- Is the band shown as a range or as a multiplier only for beginners?
- Should conflicts be resolvable inside the same session?
- If enforcement truly is settlement-only, how should the composer word that without making the player feel tricked?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Public session views omit walk-away and reservation values.
- [ ] The reservation price is never accepted from the caller.
- [ ] Out-of-band offers are rejected with a stable code and range, or the band is explicitly labelled settlement-only.
- [ ] Counterparty kind and the standing trade block stay visible.
- [ ] Repeated sessions across days never recover the secret exactly.
- [ ] A recovered reservation price is flagged as a finding.
- [ ] No held note states a relationship about the hidden number.
- [ ] The offer amount is unit-labelled in dollars, bounded by the band and defaults to the mark; an unavailable band is stated.
- [ ] The session card and composer render at 360 px without horizontal overflow, pass axe with no serious/critical violations, and Escape returns focus to the session card.
- [ ] A test names the behaviour: an out-of-band offer returns the stable code with the range and no reservation value appears in any public view.

## Core dependencies (out of scope)

- Reservation pricing and band enforcement are engine authority; the UI shows the band and the mark.
- Session redaction is tool-layer behaviour; the UI can only show what is projected.
- Counterparty standing and conflicts are reputation authority; the UI displays them.
- Offer validation is dispatcher behaviour; the UI renders its code.
- If the engine does not publish the band, the composer shows "Range unavailable" rather than guessing.
