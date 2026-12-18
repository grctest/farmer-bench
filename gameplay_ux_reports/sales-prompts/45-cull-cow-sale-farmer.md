# Cull cow sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/45-cull-cow-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `cull_livestock` posts an engine-valued sale with transport welfare and a cull-class advisory, the herd page shows an ordered sale gate, and the Market desk's `Culls` slice now derives a live quote from the cull price curve. But the herd's own quote is still read from old records, the guided cull form has no head-count or transport field, the transport is fixed at standard four hours, there is no destination picker, no keep-versus-cull comparison and no settlement ticket.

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
| Ranked cull candidates with a reason | no | no | no | No candidate list exists; the herd board shows herds (`src/_astro/src/components/game/animals-desk.tsx:3031-3145`) and `buildSuggestions` has no cull branch (`src/_astro/src/game/suggestions.ts:103-463`). The Market `Culls` slice is sorted by id, not severity (`src/farmbench/engine/observe-views.ts:1554-1558`) |
| Live cull quote on the animal | partial | partial | partial | The Market `Culls` slice derives `readQuoteCentsPerHead` from `cullPriceCurve` (`observe-views.ts:1554-1587`, `src/_astro/src/components/game/market-desk.tsx:1334-1338`); the herd Sell tab still reads historical records (`animals-desk.tsx:1924`, `:2124-2128`) |
| Quote factor rows | no | no | no | The slice returns one price plus class, months late and reason (`observe-views.ts:1575-1585`); no base/weight/condition/grade rows appear on any screen |
| Gate status with cause and date | partial | partial | partial | `SaleGateBanner` lists standstill, quarantine, withdrawal and three unchecked rows with days remaining (`src/_astro/src/game/herd-plan.ts:855-918`, `src/_astro/src/components/game/sale-gate-banner.tsx:48-141`); it shows days left, never a clearing date |
| Blocked animal still shows sellable actions | partial | partial | no | Sale actions are filtered from the herd board when a block exists (`animals-desk.tsx:2190-2196`) and a `Sale blocked` badge repeats the reason (`:3107-3115`) |
| Transport welfare affects the outcome | partial | partial | no | The cull hard-codes standard condition and four hours and echoes caller transport args as ignored (`src/farmbench/tools/registry/animal-care.ts:1041-1052`); only the result reports the score after the fact (`:1141-1147`) |
| Destination picker by name and grade | no | no | no | `cull_livestock` takes no destination (`animal-care.ts:988-1012`; the catalog entry adds no fields, `src/_astro/src/game/action-catalog.ts:1217-1224`) |
| Bounded head count on the cull | no | partial | no | The handler reads `headCount`/`head`/`count` with a default of 1 (`animal-care.ts:998-1002`), but the guided dialog exposes no head field (`action-catalog.ts:1217-1224` has no `extraInputs`) |
| Net preview and keep-cost comparison | partial | partial | no | Dry run can show the payout and cull class (`src/farmbench/tools/registry.ts:235-247` enables livestock previews); no per-day keep cost sits beside it and the ration summary is unpriced (`animals-desk.tsx:1925`) |
| Settlement ticket reconciling to preview | partial | partial | partial | The receipt lists settlement-shaped lines (`src/_astro/src/components/game/action-dialog.tsx:1006`), but `payoutCents` is not a net key so `SettlementTicket` does not build (`src/_astro/src/game/settlement-preview.ts:63-66`, `:179-194`) |
| Keep instead, with a reason and a snooze | no | no | no | No such action exists in the catalog (`action-catalog.ts` has no keep/snooze entry) |
| Animal leaves only when cash posts | yes | yes | partial | One atomic handler removes head and records the sale (`animal-care.ts:1053-1116`); the result posts `payoutCents` and `remainingHead` (`:1117-1148`) |
| Welfare badge and written reason | partial | partial | no | Transport score, shrink and violation are returned after the sale (`animal-care.ts:1141-1147`); nothing warns before Confirm |
| AI herd-cull view | no | no | no | The cockpit groups tool decisions by domain (`src/_astro/src/game/decision-trace.ts:94-103`, `decision-trace-panel.tsx:163-230`), not per-animal cull reasoning |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No cull-candidate view. `cullClassForHerd` already ranks herds in the engine (`observe-views.ts:1554-1555`), but the dashboard has no Animals > Cull screen and no per-animal reason card.
- The herd's "Cull quote" is a record search (`herd-plan.ts:694-700`), not the live quote. If no sale record references the herd it says `No sale quote references this herd` (`animals-desk.tsx:2124-2128`), even while the Market `Culls` slice holds a current price - two numbers that can disagree.
- The quote has no factors. `cullPriceCurve` is already applied in the slice (`observe-views.ts:1570-1574`) but only its final price is published (`:1582-1584`), so no row can teach base, weight, condition or grade.
- Gate rows have no clearing date. `saleGate` publishes `daysRemaining` only (`herd-plan.ts:855-891`); the prompt wants `until day 214 (herd TB test)` and a link to the cause.
- The guided cull has no head count. The handler defaults to one head (`animal-care.ts:998-1002`) and the dialog offers no field (`action-catalog.ts:1217-1224`), so a student cannot cull a whole cull group from the guided flow even though the prompt requires a bounded, defaulted head count.
- Transport is not a decision on the cull path: args are ignored and the outcome uses standard/four hours (`animal-care.ts:1041-1052`), so the welfare badge can only be read after the fact.
- No destination choice, so the "processor accepts this grade" failure cannot be explored or recovered from.
- No keep-cost-per-day line. The ration summary exists (`animals-desk.tsx:1925`, `herd-plan.ts:687-692`) but it is not priced against the cull quote.
- No settlement ticket: the cull returns `payoutCents`, not `netCents`, so the ticket builder skips it (`settlement-preview.ts:179-194`, `:208-209`).
- No "keep instead" verb, so a dismissed recommendation is simply forgotten.
- The receipt speaks engine: `OutcomeBanner` renders raw cents with no money formatting and a `Code:` line (`src/_astro/src/components/game/outcome-banner.tsx:596-615`), and the care card prints the raw `enablingTool` string (`animals-desk.tsx:2273-2277`).
- The herd board caps its action buttons at three (`animals-desk.tsx:2190-2196`), so `Cull an animal` can be crowded out of the row even when it is the right verb.

## Proposed UX

- **Cull candidates card** at the top of the Animals desk: ranked rows with tag, species, age, production, condition score, one-sentence reason (`8 years old, 3 low-production lactations`), the live quote, keep cost per day and a gate chip; one primary `Review cull`.
- **Cull card** for one animal: header tag and species, the reason, the quote as read-only factor rows (base curve, weight, condition, grade), gate chips with cause and clear date, a transport panel (destination, day, truck, welfare badge with money effect or refusal), a net preview and a keep-versus-sell line.
- **Keep versus sell block**: `Sell now: $835 net` beside `Keep: $2.40/day feed · quote falls ~$3/day after 8 years`; `Keep N days` records a reason and re-raises the recommendation later.
- **Blocked state**: `Cannot move until day 214 - herd TB test` with `Schedule after standstill`, `See vet` and `Keep home`; the animal stays and the card explains what changes on what day.
- **Destination picker**: processor or auction rows with grade accepted, distance and the transport estimate; a grade refusal names the alternative.
- **Sale confirmation**: animal, quote, transport, net and `Keep instead` as the secondary, with one sticky footer and a bounded head count defaulted to 1.
- **Settlement ticket** inside the dialog: head, weight, grade, price per cwt, transport and net, then `Sell another` and `Done`.
- Primary flow: candidate -> cull card -> gates -> transport -> preview -> confirm -> ticket -> herd update and inbox.

## Data and server needs

- Publish the cull quote with its factors in the herd observation or the sales slice (`observe-views.ts:1554-1587` currently returns one number); the curve inputs already exist in the engine.
- Point the herd Sell tab at the live slice instead of `records`, or label the record clearly as history (`herd-plan.ts:694-700`).
- Add a clearing date to gate blocks (`clearsYearIndex`/`clearsDay`) and publish withdrawal in days as well as ticks (`herd-plan.ts:855-891`).
- Honour `transport`, `transportHours`, `destinationId` and `saleDay` in `cull_livestock` (`animal-care.ts:1041-1052` currently ignores the first four) or state plainly that the cull is a fixed standard haul.
- Return a `netCents` alias and an itemized transport line so `TicketWaterfall` and `SettlementTicket` reconcile (`settlement-preview.ts:179-242`).
- A keep/snooze record needs a persisted field and a reason; no such state exists today.
- Add a bounded `headCount` input to the cull catalog entry (max = herd head) so the guided form can send more than one head.

## Accessibility

- Keyboard path: candidate row -> cull card -> gate rows -> transport picker -> Confirm -> ticket; Escape closes with a discard guard and returns focus to the candidate.
- Gate states use icon plus text plus the date, never colour alone; the welfare badge's name carries its written reason and money effect.
- Weights show lb and kg; prices show per cwt and total; money is tabular.
- At 360 px the factor rows stack above the gate chips and the net preview, the factor table scrolls in its own region, and the footer stays sticky with no page overflow.
- Reduced motion removes the truck departure animation; the ticket appears fully.
- Axe reports no serious or critical violations with the sale dialog open; the movement gate announces its cause and the day it clears.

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
- **Trust risk - the Market quote and the herd quote disagree** - prevention: one live quote source on both surfaces with a history label on records; recovery: the cull card shows which quote will settle.
- **Culling the wrong number of head** - prevention: a bounded head count with `N head in herd`; recovery: the receipt states head and `remainingHead` (`animal-care.ts:1123`, `:1128`).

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

- The cull price curve, base price and grade factors are engine values (`animal-care.ts:1068-1076` reads the default price); the UI displays them.
- Standstill and withdrawal rules come from the herd-health and compliance systems (`src/farmbench/engine/livestock-sale-gate.ts`, withdrawal gate at `:648-666`).
- Transport welfare coefficients and weather effects come from the livestock and weather engines.
- Processor demand by grade and the destination list depend on the market engine.
