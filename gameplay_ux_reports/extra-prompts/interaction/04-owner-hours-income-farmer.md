# Off-farm hours without an unfair day - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Owner's day card and Side income card now render the engine's used, hard and sustainable hours, a workload band and posted custom-hire offers, and Guided Farm carries quote-job, accept-job and record-side-income with plain copy for four ancillary refusals; the neighbour-authored custom-job board, phase-cap meter, per-offer cap note, settlement history and an hours-aware preview/receipt are still missing.

## What the prompt asks for

- **One shared hour budget:** off-farm wages and custom work draw from the same published owner-hour allowance as farm chores.
- **Honest settlement:** accepted hours and rate settle once, at the quoted price, into the right ledger line.
- **Refuse, don't overdraw:** asking for more hours than remain is refused in plain language and posts no income.
- **Custom work needs proof:** a custom-work payment requires a completed, machine-bound job; the hour bound applies before settlement.
- **Caps are visible:** phase and season caps truncate income through the ledger and tell the caller exactly how much was capped.
- **Fatigue is a workload signal:** the owner status shows workload and hours so the player can plan, without modelling the owner's private life.
- **Where it appears:** Owner's day card, Side income panel, custom-job board and settlement journal line; Manual's owner-status and ancillary-income forms plus a quoting custom-job form; the AI cockpit's requested hours, remaining hours, conflict result and ledger delta.
- **Core loop:** notice "3 of 12 owner hours used - workload steady" and the remaining cap -> choose a shift or job with hours pre-filled -> confirm after gross, cap, net and squeezed chores -> read the receipt -> plan tomorrow.
- **Screens:** a 12-hour dial split into chores, off-farm and free with a band label and "You have 4 owner hours left today"; phase and season cap bars; offers with hours and pay range; job detail with derived hours, rate, deadline, buyer standing and evidence checklist; a receipt with hours, rate, gross, cap applied, net, ledger line and chores impact; an empty state.
- **Never hide:** whether a payment came from wages or custom work, whether the cap clipped it, or whether work evidence was checked.
- **Estimates vs settled:** quoted pay is an estimate until the receipt; the receipt is the settled number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Owner's day with used, left and sustainable vs hard limit | yes | no | no | `people-desk.tsx:610-623`; owner row from `observation.ts:4252-4290`; `capacity.ts:567-585` |
| 12-hour dial split into chores / off-farm / free | partial | no | no | `people-desk.tsx:180-253` draws one used fraction plus a 10 h tick (`crew-plan.ts:906-948`); no split by activity |
| Workload band as a word, not colour alone | partial | partial | partial | Crew fatigue band `people-desk.tsx:624-628`; wellbeing band is projected (`observation.ts:4286-4291`) but unrendered; `get_owner_status` at `registry/observe.ts:1695-1707` |
| Shared budget across chores and side income | partial | partial | no | Copy says it is shared (`people-desk.tsx:649-654`), but settlement compares the request to the full 12 h cap, not to hours left (`registry/finance.ts:2888-2898`, `custom-job-market.ts:379-391`) |
| Wage-shift entry | yes | yes | no | `action-catalog.ts:1266-1280`; `registry/finance.ts:2746-2751` |
| Quote a custom job | partial | yes | no | `action-catalog.ts:1249-1256`; `registry/market-channels.ts:1389-1400`; the form makes `offerId` required (`action-dialog.tsx:72-84`) though the tool lists all offers when it is omitted |
| Accept a custom job | partial | yes | no | `action-catalog.ts:1258-1264`; `registry/market-channels.ts:1405-1424`; no screen opens this action |
| Custom-job board with deadline, standing and evidence | no | no | no | Offers with service, deadline and derived hours (`custom-job-market.ts:46-59`, `222-276`) are never projected; `observe-views.ts:1817-1846` publishes only posted offers |
| Offer list with rate, units and licence | partial | partial | no | Side income list `people-desk.tsx:716-741`; Market duplicate `market-depth.tsx:625-649` |
| Phase-cap meter | no | no | no | Phase caps exist (`ancillary-income.ts:21-26`, $60/$90/$45/$30 by phase); only the action description mentions them (`action-catalog.ts:1268-1270`) |
| Season-cap meter | partial | partial | no | Remaining cap only, and only when offers exist (`people-desk.tsx:703-707`; `observe-views.ts:1831-1846`) |
| Settlement receipt with hours, gross, cap and net | partial | partial | partial | `record_ancillary_income` returns cents and caps but no hours (`registry/finance.ts:3204-3221`); accept-job adds `ownerHours` (`custom-job-market.ts:528-544`); generic ticket `action-dialog.tsx:293-397`; raw rows `outcome-banner.tsx:595-608` |
| Hour-conflict refusal that posts nothing | yes | yes | yes | `language.ts:162-163`; `registry/finance.ts:2896-2898`; `custom-job-market.ts:381-390` |
| No-evidence, no-offer and already-accepted copy | yes | yes | yes | `language.ts:164-169`; `custom-job-market.ts:342-353`; `registry/finance.ts:2874-2883` |
| Custom-work licence copy | no | no | no | `LICENCE_REQUIRED` maps to seed-licence text (`language.ts:179-180`) while custom work returns the same code (`custom-job-market.ts:354-363`) |
| Settlement history | no | no | no | `CustomJobMarketState.settled` and `acceptedOfferIds` exist (`custom-job-market.ts:61-75`, `504-525`) with no projection; journal is a generic turn list (`journal-panel.tsx:194-278`) |
| Empty state | yes | n/a | n/a | `people-desk.tsx:711-714` |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- The neighbour-authored custom-job board does not exist: `publishedCustomJobOffers` (`custom-job-market.ts:222-276`) is never called by a view, and the `customHire` slice is built only from offers posted through `custom_offer:` entries (`observe-views.ts:1817-1846`; `finance.ts:52-74`).
- The `accept-job` catalog entry has no entry point: the Side income offer buttons open `record_ancillary_income` (`people-desk.tsx:728-737`), and no component references `accept_custom_job` (grep finds only `action-catalog.ts:1258-1264`).
- The guided forms mark every extra input as required: `deriveInputs` never sets `optional` for extras (`action-catalog.ts:1777-1796`) and the dialog disables Review until all are filled (`action-dialog.tsx:72-84`). "Take a wage shift" therefore demands an `offerId`, and with a non-empty `offerId` the engine no longer takes the wage-only branch (`registry/finance.ts:2760-2761`), so a pure wage shift cannot be submitted through that form.
- The quote form forces `offerId` even though `quote_custom_job` is designed to list every published offer when it is omitted (`registry/market-channels.ts:1389-1400`), and there is no offer picker: `entityOptions` knows no `offerId`.
- The hours field on accept-job is labelled like the job's hours but is passed as *extra* off-farm hours added to `units × hoursPerUnit` (`custom-job-market.ts:209-215`, `379-380`).
- Hours are absent from the success receipt: `record_ancillary_income` publishes `ownerHours` only in the `CAPACITY_EXCEEDED` refusal (`registry/finance.ts:2896-2898` vs `3204-3221`), so the preview cannot show hours booked or hours left after.
- No phase-cap meter or per-offer "cap would pay X of Y" note exists; offers show only a flat rate and unit count (`people-desk.tsx:726-727`), while phase and season caps are computed in the tool (`registry/finance.ts:2989-3007`).
- The Side income header says "No cap published yet" on a fresh run because `capCents` is null without an ancillary block (`observe-views.ts:1832-1838`), even though the season cap is a published constant (`ancillary-income.ts:33`); the header also disappears entirely when there are no offers (`observe-views.ts:1831-1846`).
- The Owner's day card shows the crew fatigue band, not the owner wellbeing band or rest-day hint that the same row already carries (`people-desk.tsx:624-628` vs `observation.ts:4286-4291`).
- The season-cap ledger is split: the header reads `extendedSystems.ancillary` (`observe-views.ts:1832-1838`), while `accept_custom_job` tracks its own season total in `customJobMarket.settled` and never updates the ancillary block (`custom-job-market.ts:392-415`, `504-525`).
- The result banner prints details as bare key/value pairs with no units or money formatting ("Gross cents 9000") (`outcome-banner.tsx:229-235`, `595-608`); the journal formats cents but not hours (`journal-panel.tsx:264-275`).
- Two offer surfaces (People "Side income", Market "Custom hire") show the same projection with different copy and no shared component (`people-desk.tsx:674-772`; `market-depth.tsx:598-663`).

## Proposed UX

- **Owner's day card (People desk, kept where it is):** the ring becomes three named segments - chores, off-farm, free - with a legend and the sentence "You have 4 owner hours left today." Keep the "10 h sustainable · 12 h hard" badge and add the wellbeing band plus "rest day recommended" from the row, and a tomorrow preview when 0 remain.
- **Dial accessibility:** the visible text and `aria-label` name each segment ("Chores 6, off-farm 2, free 4 of 12"), not just a total.
- **Phase and season cap bars (Side income header):** two labelled bars with used, remaining and cap in text, always rendered (even with zero offers), reading the engine's remaining values; the phase bar names the current phase's cap.
- **Offer rows:** service and neighbour name, units, derived owner hours, rate, deadline, standing, licence badge, and a "cap would pay X of Y" note when the phase or season cap would clip. A primary "Accept" opens accept-job pre-filled with the offer id; a secondary "Quote" opens the read-only quote.
- **Custom-job board:** a table of neighbour and posted offers, filterable by service, sorted by deadline, with an accepted marker; a detail drawer shows the evidence checklist and links the machine-bound order.
- **Separate wage and custom forms:** "Take a wage shift" shows only hours and rate; "Settle a custom job" shows an offer select, the derived hours, and the completed/date fields. No cross-contamination of fields.
- **Preview and confirm:** hours requested, remaining before/after, rate, gross, cap applied (paid and unpaid), liability, net, and the chores that will be squeezed; confirm stays a distinct second step.
- **Settlement receipt:** source chip (Wage / Custom), hours, rate, gross, cap applied, net, ledger line, chores impact, and a "paid in part - the remainder is not carried" sentence when clipped.
- **Hour-conflict card:** "This needs 10 hours but only 4 remain. Nothing was paid. Try a shorter job or tomorrow." with tomorrow's dial and a trim-chores link.
- **History:** a bounded table of settled entries (day, source, offer, hours, gross, capped, net, outcome) with capped rows showing both parts.
- **Empty state:** "No off-farm hours today. Your owner hours are all in the farm." plus a "Post an offer" action.
- **Primary flow:** read the dial -> open Side income -> compare capped pay -> accept -> read the receipt -> watch the dial move -> decide to stop or take more.

## Data and server needs

- Project the neighbour market: service, neighbour name, units, hours per unit, derived owner hours, deadline day/year, licence flag, source and accepted flag from `publishedCustomJobOffers` and `CustomJobMarketState` (`custom-job-market.ts:46-75`, `222-276`), either inside `desks.sales.customHire` or a new `customJobs` slice.
- Publish owner hours in `observation.owner` beyond used/budget/cap: `remainingHours`, `remainingSustainableHours`, `projectedHoursAfterBinding` from `ownerHoursStatusForState` (`labor-system.ts:129-161`; `capacity.ts:567-599`), currently only returned by the labor tool (`registry/labor.ts:2134`).
- Publish cap state independent of offers: `phaseCapCents`, `phaseRecordedCents`, `phaseRemainingCents` from `ancillary-income.ts:21-51` and `state.extendedSystems.ancillary`, plus `seasonCapCents`, `seasonIncomeCents`, `seasonRemainingCents` (`observe-views.ts:1832-1838`).
- Extend the ancillary result details with `ownerHours`, `ownerHoursRemaining`, `paidCents`, `capAppliedCents`, `source: 'wage' | 'custom'`, `ledgerEntryId` and the squeezed-chore hours; accept-job already returns `ownerHours` and `cappedCents` (`custom-job-market.ts:528-544`).
- Project settlement history from `customJobMarket.settled` and `acceptedOfferIds` (`custom-job-market.ts:61-75`) or from ledger entries posted to `custom_work`, bounded and day-sorted.
- Add `offerId` entity options (from the projected offers) so forms select instead of type (`entity-options.ts`).
- Let a catalog definition mark extra inputs optional, or split `record-side-income` into wage and custom definitions, so the form matches the tool's optional surface (`action-catalog.ts:1768-1797`).
- Split `LICENCE_REQUIRED` copy or add a `CUSTOM_WORK_LICENCE_REQUIRED` code with a next step (`language.ts:179-180`; `custom-job-market.ts:354-363`).
- Keep seed redaction unchanged.

## Accessibility

- The ring already has an `aria-label` and a text equivalent (`people-desk.tsx:185-200`, `244-251`); extend both to name each segment and the band.
- Workload bands keep a word; add an icon and an "over the hard limit" word, since the ring currently signals overtime only by turning destructive (`people-desk.tsx:220`).
- Money and hours stay tabular; the result banner needs units and money formatting for hours and cents keys (`outcome-banner.tsx:595-608`), and capped values must show paid and unpaid parts.
- Keyboard: the offer list should be a real table with a header and roving focus; the Accept button is already a native button (`people-desk.tsx:728-737`).
- Announce the preview summary through a polite live region before the confirm control; the dialog currently has no live region (only error alerts, `action-dialog.tsx:346`).
- Reduced motion: the ring is static (no spinning needle) and the journal stamp is the only motion; add nothing to decision surfaces. Sound stays opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows the owner is also a worker with finite hours and that the farm and the job compete for them.
- **Likely misconception:** side income is free money done at night. The dial and the shared-budget sentence must show it consumes the same hours as chores - and today the settlement check does not, so the lesson would be false.
- **First success:** take a short wage shift, see cash post, the dial move and the chores list adapt - the last part cannot happen until chores and side income share one check.
- **Teaching order:** owner hours -> wage shift -> hour conflict -> custom job -> evidence -> phase cap -> season cap.
- **Safe practice:** Practice mode with a short shift; a custom job with a missed deadline shows the liability band without ending the run.

## Usability risks

- **Side income assumed unlimited** - prevention: the shared dial and pre-filled hours; recovery: the conflict card with tomorrow's preview.
- **A capped payment reads as a failure** - prevention: "paid $X of $Y, capped" wording with no error tone; recovery: the history row keeps both parts.
- **The wage form silently becomes a custom settlement** - prevention: separate forms and an offer select; recovery: clearing the offer returns to wage-only.
- **Trust risk: the dial says 2 hours left but the tool accepts 6** - prevention: one engine source for remaining hours in both card and check; recovery: the refusal shows requested vs available and the card shows the same basis.
- **Custom work pays without proof** - prevention: the evidence checklist and the linked completed order before Accept; recovery: the refusal names the missing order.

## Emotional experience and pacing

- **Before:** mild temptation - side money looks easy.
- **During:** the arithmetic of a day made pleasant by a readable dial and a clear cap.
- **After:** either the satisfaction of extra cash or the honest cost of a tired owner, never a surprise deduction.
- **Peak and ending:** the peak is a custom job settling on time with full pay; the ending is the evening check where the player chooses to stop. Remove the feeling of being punished by an invisible rule - the split cap ledger and the full-cap check are exactly that feeling today.

## Juice and feedback moments

- **Shift settled** (level 2): the cash line posts, the dial moves and the amount appears in words; reduced motion: dial snaps, cash fades in; sound: soft register click, opt-in.
- **Hour conflict** (level 1): the remaining-hours field holds a static amber state with the shortfall sentence; reduced motion: same static field; sound: none.
- **Cap reached** (level 2): the cap bar fills exactly and the receipt splits paid and capped; reduced motion: static split; sound: one low note, opt-in.

## Open questions

- Is a 12-hour owner day legible to students, or should hours read as a fraction of a workday with a 10 h sustainable mark?
- Should the phase cap live in the Side income header or only in the preview, given it changes every phase?
- Should neighbour-authored offers and posted offers share one board, or does one belong to Market and the other to People?
- Does the owner card belong in People (hours are labour) or Finance (income is money), and what does moving it cost in findability?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A wage or custom-work request beyond the remaining owner hours is refused with a plain reason and posts no income.
- [ ] Accepted hours and rate settle exactly once, and the receipt shows hours, gross, cap and net.
- [ ] A capped payment is reported as paid-with-cap, never as a rejection.
- [ ] A custom-work payment without completed, machine-bound evidence is refused and says what is missing.
- [ ] The offer board shows each offer's hours, deadline, standing and evidence needs from the engine, with no UI-invented values.

## Core dependencies (out of scope)

- Owner-hour bands, the conflict check and cap arithmetic are engine-owned; the UI displays them and never recomputes them. The engine still compares a request to the full 12 h cap (`registry/finance.ts:2888-2898`; `custom-job-market.ts:379-391`) instead of hours left, and the two season ledgers (`observe-views.ts:1832-1838` vs `custom-job-market.ts:392-415`) still need one authority.
- Ledger posting for wage and custom-work income is the engine's authority; the receipt mirrors its values.
- Worker injury and illness remain the hired-labor system's concern and are not modelled on the owner card.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The neighbour-authored custom-job board does not exist: `publishedCustomJobOffers` (`custom-job-market.ts:222-276`) is never called by a view, and the `customHire` slice is built only from offers posted through `custom_offer:` entries (`observe-views.ts:1817-1846`; `finance.ts:52-74`).
  - The `accept-job` catalog entry has no entry point: the Side income offer buttons open `record_ancillary_income` (`people-desk.tsx:728-737`), and no component references `accept_custom_job` (grep finds only `action-catalog.ts:1258-1264`).
  - The guided forms mark every extra input as required: `deriveInputs` never sets `optional` for extras (`action-catalog.ts:1777-1796`) and the dialog disables Review until all are filled (`action-dialog.tsx:72-84`). "Take a wage shift" therefore demands an `offerId`, and with a non-empty `offerId` the engine no longer takes the wage-only branch (`registry/finance.ts:2760-2761`), so a pure wage shift cannot be submitted through that form.
  - The quote form forces `offerId` even though `quote_custom_job` is designed to list every published offer when it is omitted (`registry/market-channels.ts:1389-1400`), and there is no offer picker: `entityOptions` knows no `offerId`.
  - The hours field on accept-job is labelled like the job's hours but is passed as *extra* off-farm hours added to `units × hoursPerUnit` (`custom-job-market.ts:209-215`, `379-380`).
  - Hours are absent from the success receipt: `record_ancillary_income` publishes `ownerHours` only in the `CAPACITY_EXCEEDED` refusal (`registry/finance.ts:2896-2898` vs `3204-3221`), so the preview cannot show hours booked or hours left after.
  - No phase-cap meter or per-offer "cap would pay X of Y" note exists; offers show only a flat rate and unit count (`people-desk.tsx:726-727`), while phase and season caps are computed in the tool (`registry/finance.ts:2989-3007`).
  - The Side income header says "No cap published yet" on a fresh run because `capCents` is null without an ancillary block (`observe-views.ts:1832-1838`), even though the season cap is a published constant (`ancillary-income.ts:33`); the header also disappears entirely when there are no offers (`observe-views.ts:1831-1846`).
  - The Owner's day card shows the crew fatigue band, not the owner wellbeing band or rest-day hint that the same row already carries (`people-desk.tsx:624-628` vs `observation.ts:4286-4291`).
  - The season-cap ledger is split: the header reads `extendedSystems.ancillary` (`observe-views.ts:1832-1838`), while `accept_custom_job` tracks its own season total in `customJobMarket.settled` and never updates the ancillary block (`custom-job-market.ts:392-415`, `504-525`).
  - The result banner prints details as bare key/value pairs with no units or money formatting ("Gross cents 9000") (`outcome-banner.tsx:229-235`, `595-608`); the journal formats cents but not hours (`journal-panel.tsx:264-275`).
  - Two offer surfaces (People "Side income", Market "Custom hire") show the same projection with different copy and no shared component (`people-desk.tsx:674-772`; `market-depth.tsx:598-663`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
