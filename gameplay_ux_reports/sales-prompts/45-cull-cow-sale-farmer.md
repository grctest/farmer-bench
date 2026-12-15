# Cull cow sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/45-cull-cow-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `cull_livestock` posts an engine-valued sale with transport welfare, the herd page shows an ordered sale gate and the Market desk publishes a live cull-class quote, but the quote on the herd is read from old records rather than the engine, the transport is fixed at standard four hours, there is no destination picker, no keep-versus-cull cost comparison and no settlement ticket.

## What the prompt asks for

- Culling as a positive management skill: a ranked cull-candidate list with a reason for each animal.
- A cull card showing the quote and its factor rows - base curve, weight, condition, grade.
- Real movement gates: standstill, withdrawal and disease controls, each with the cause and the date it clears.
- Transport welfare that changes the outcome or refuses the load, with a written reason.
- A direct processor sale that settles cash with no buyer negotiation.
- A net preview - gross quote, transport, net - and a keep-cost-per-day comparison.
- An in-dialog settlement ticket that reconciles to the preview.
- A "keep instead" action that dismisses the recommendation for N days with a reason.
- An animal removed from the herd only when cash posts.
- Accessible gate states (icon plus text plus date), lb and kg, price per cwt and total, and a welfare badge with a written reason.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ranked cull candidates with a reason | no | no | no | No candidate list exists; the herd board shows herds, not animals (`animals-desk.tsx:2941-3067`) and suggestions never mention culls (`suggestions.ts`, no cull entry) |
| Live cull quote on the animal | partial | partial | partial | The Market desk `Culls` slice has `readQuoteCentsPerHead`, class, months late and reason (`observe-views.ts:1541-1573`, `market-desk.tsx:1044-1048`); the herd Sell tab reads historical records (`herd-plan.ts:693-698`, `animals-desk.tsx:2016-2020`) |
| Quote factor rows | no | no | no | The slice publishes one number and a reason (`observe-views.ts:1562-1572`); no base/weight/condition/grade rows on any screen |
| Gate status with cause and date | partial | partial | partial | `SaleGateBanner` lists standstill, quarantine, withdrawal and three unchecked rows (`herd-plan.ts:853-916`, `sale-gate-banner.tsx:35-98`); it shows days remaining, not a clearing date, and withdrawal may be ticks (`animals-desk.tsx:2146-2148`) |
| Blocked animal still shows sellable actions | partial | partial | no | Sale actions are filtered from the herd board when a block exists (`animals-desk.tsx:2082-2088`) and a `Sale blocked` badge repeats the reason (`:3025-3033`) |
| Transport welfare affects the outcome | partial | partial | no | The cull hard-codes standard condition and four hours and ignores caller transport args (`animal-care.ts:1021-1032`); the live-sale path honours them (`registry-livestock.ts:2861-2894`) |
| Destination picker by name and grade | no | no | no | `cull_livestock` takes no destination (`action-fields.ts:474`, `animal-care.ts:968-1017`) |
| Net preview and keep-cost comparison | partial | partial | no | Dry-run receipt can show the payout (`action-dialog.tsx:422-440`); no per-day keep cost sits beside it and no summary line is written for the cull (`action-summary.ts:449-488`) |
| Settlement ticket reconciling to preview | partial | partial | partial | The receipt lists up to four cents rows (`action-dialog.tsx:905-910`); `payoutCents` is not a net key so `SettlementTicket` does not render (`settlement-preview.ts:37-44`) |
| Keep instead, with a reason and a snooze | no | no | no | No such action in the catalog (`action-catalog.ts` cull entry `:1213-1220`) |
| Animal leaves only when cash posts | yes | yes | partial | One atomic handler removes head and records the sale (`animal-care.ts:1033-1096`); the result posts `payoutCents` and `remainingHead` (`:1098-1128`) |
| Welfare badge and written reason | partial | partial | no | Transport score, shrink and violation are returned (`animal-care.ts:1121-1127`) but only after the sale; nothing warns before |
| AI herd-cull view | no | no | no | The cockpit shows grouped tool decisions (`decision-trace-panel.tsx:163-230`), not per-animal cull reasoning |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No cull-candidate view. `cullClassForHerd` already ranks herds in the engine (`observe-views.ts:1541-1545`), but the dashboard has no Animals > Cull screen and no per-animal reason card.
- The herd's "Cull quote" is a record search (`herd-plan.ts:693-698`), not the live quote. If no sale record references the herd it says `No sale quote references this herd` (`animals-desk.tsx:2016-2020`), even while the Market `Culls` slice holds a current price.
- The quote has no factors. `cullPriceCurve` returns class, base, months late and a multiplier in the engine (`animal-care.ts:1048-1066` reads only the default price), but no factor rows reach the UI.
- Gate rows have no clearing date. `saleGate` publishes `daysRemaining` only (`herd-plan.ts:858-889`); the prompt wants `until day 214 (herd TB test)` and a link to the cause.
- Transport is not a decision on the cull path: args are ignored and the outcome uses standard/four hours (`animal-care.ts:1021-1032`), so the welfare badge can only be read after the fact.
- No destination choice, so the "processor accepts this grade" failure cannot be explored or recovered from.
- No keep-cost-per-day line. The ration summary exists (`herd-plan.ts:685-690`) but it is not priced against the cull quote.
- No settlement ticket: the cull returns `payoutCents`, not `netCents`, so the ticket builder skips it (`settlement-preview.ts:153-167`).
- No "keep instead" verb, so a dismissed recommendation is simply forgotten.

## Proposed UX

- **Cull candidates card** at the top of the Animals desk: ranked rows with tag, species, age, production, condition score, one-sentence reason (`8 years old, 3 low-production lactations`), the live quote, keep cost per day and a gate chip; one primary `Review cull`.
- **Cull card** for one animal: header tag and species, the reason, the quote as read-only factor rows (base curve, weight, condition, grade), gate chips with cause and clear date, a transport panel (destination, day, truck, welfare badge with money effect or refusal), a net preview and a keep-versus-sell line.
- **Keep versus sell block**: `Sell now: $835 net` beside `Keep: $2.40/day feed · quote falls ~$3/day after 8 years`; `Keep N days` records a reason and re-raises the recommendation later.
- **Blocked state**: `Cannot move until day 214 - herd TB test` with `Schedule after standstill`, `See vet` and `Keep home`; the animal stays and the card explains what changes on what day.
- **Destination picker**: processor or auction rows with grade accepted, distance and the transport estimate; a grade refusal names the alternative.
- **Sale confirmation**: animal, quote, transport, net and `Keep instead` as the secondary, with one sticky footer.
- **Settlement ticket** inside the dialog: head, weight, grade, price per cwt, transport and net, then `Sell another` and `Done`.
- Primary flow: candidate -> cull card -> gates -> transport -> preview -> confirm -> ticket -> herd update and inbox.

## Data and server needs

- Publish the cull quote with its factors in the herd observation or the sales slice (`observe-views.ts:1541-1573` currently returns one number); the curve inputs already exist in the engine.
- Point the herd Sell tab at the live slice instead of `records`, or label the record clearly as history (`herd-plan.ts:693-698`).
- Add a clearing date to gate blocks: `clearsYearIndex`/`clearsDay`, and publish withdrawal in days as well as ticks (`herd-plan.ts:858-889`).
- Honour `transport`, `transportHours`, `destinationId` and `saleDay` in `cull_livestock` (currently ignored, `animal-care.ts:1021-1032`) or state plainly that the cull is a fixed standard haul.
- Return a `netCents` alias and itemized transport line so `TicketWaterfall` and `SettlementTicket` reconcile (`settlement-preview.ts:175-217`).
- A keep/snooze record needs a persisted field and a reason; no such state exists today.

## Accessibility

- Keyboard path: candidate row -> cull card -> gate rows -> transport picker -> Confirm -> ticket; Escape closes with a discard guard and returns focus to the candidate.
- Gate states use icon plus text plus the date, never colour alone; the welfare badge's name carries its written reason and money effect.
- Weights show lb and kg; prices show per cwt and total; money is tabular.
- At 360 px the factor rows stack above the gate chips and the net preview, the factor table scrolls in its own region, and the footer stays sticky with no page overflow.
- Reduced motion removes the truck departure animation; the ticket appears fully.

## Player mental model and learnability

- **Prerequisites:** the student owns a herd, can read an animal card and understands a withdrawal period from treatments.
- **Likely misconception:** culling is a failure. It is a management decision, and keeping a low-producing cow costs feed every day.
- **First success:** open a candidate, read the factors, check the gates and sell one cow with the ticket matching the preview.
- **Teaching order:** candidate and reason -> quote factors -> gates -> transport welfare -> sale and ticket -> keep-versus-sell.
- **Safe practice:** a guided card after a cow drops in production; a blocked sale keeps the animal and explains the next valid day.

## Usability risks

- **Selling during a standstill or withdrawal** - prevention: gate chips with the clearing date; recovery: `Schedule after standstill` re-books the same animal.
- **Ignoring transport welfare** - prevention: the badge states the money effect or refusal before Confirm; recovery: a cooler day or a knowingly accepted lower quote.
- **Culling without the keep comparison** - prevention: keep cost per day beside the quote; recovery: `Keep instead` records the reason and snoozes.
- **Trusting the quote as a guess** - prevention: factor rows and a labelled estimate; recovery: the ticket reconciles to the preview.
- **A blocked animal looking sellable** - prevention: the gate disables the verb and names the cause and date; recovery: the re-book path.

## Emotional experience and pacing

- **Before:** a farmer's matter-of-fact scan of the herd.
- **During:** thoughtful weighing - the reason, the gates, the cost of keeping.
- **After:** a clean sale with no guilt; a blocked sale that informs rather than punishes.
- **Peak and ending:** the confirmation is the peak; the ticket is the ending. Remove callousness: every recommendation has a reason.

## Juice and feedback moments

- **Cull recommendation** (level 1): the badge appears on the row with its reason; reduced motion: same; sound: none.
- **Gate chip** (level 1): icon, text and date; reduced motion: same; sound: none.
- **Sale settlement** (level 3, milestone): the factor rows resolve into the ticket net; reduced motion: final table; sound: a truck engine fading, opt-in.
- **Transport badge** (level 1): good, marginal or poor with its effect; reduced motion: text only; sound: none.

## Open questions

- Do students check gates before selling, or only after a refusal?
- Does the keep-cost comparison change cull timing?
- Is the welfare badge legible as a money effect, or only as a warning?

## Acceptance criteria

- [ ] A student can find a cull candidate, understand why, check gates and sell without JSON.
- [ ] A student can complete the core task without reading a raw tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The quote shows its factors and is the price that settles.
- [ ] A standstill or withdrawal blocks the sale with the reason and the date it clears.
- [ ] Transport welfare either changes the quote or refuses the sale, with an explanation.
- [ ] The animal leaves the herd only when cash is posted.
- [ ] A keep-instead comparison shows the daily cost of keeping.
- [ ] A blocked sale leaves the farm unchanged and offers the next valid action.
- [ ] The settlement ticket reconciles to the quote preview.
- [ ] The head count is whole-numbered, bounded by the selected animals, unit-labelled and defaulted.
- [ ] The quote is read-only factor rows and the player never types a price.
- [ ] A test names the movement gate: a cull during a standstill or withdrawal is refused and the animal stays.

## Core dependencies (out of scope)

- The cull price curve, base price and grade factors are engine values (`animal-care.ts:1048-1066`); the UI displays them.
- Standstill and withdrawal rules come from the herd-health and compliance systems (`livestock-sale-gate.ts:467-530`).
- Transport welfare coefficients and weather effects come from the livestock and weather engines.
- Processor demand by grade and the destination list depend on the market engine.
