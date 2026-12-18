# Deadstock versus cull - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/47-deadstock-versus-cull-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine separates deadstock from cull: a dead animal cannot be sold, the disposal clock carries a 24-72 hour window, a $150 late fine and paid render/compost paths, and the dashboard shows the refusal, the gate chips and a raw `Disposal` slice. But there is no deadstock card, compliance banner, countdown card, guided dispose verb or paired inbox contrast, and the two disposal tools that exist charge different prices for the same method names.

## What the prompt asks for

- A sharp teaching contrast: deadstock is a cost and a compliance task; a live cull is a sale.
- A disposal deadline as a visible countdown with consequences.
- Compliance status moving from compliant to at-risk to overdue, each with an action.
- A mortality event card in the inbox and a Deadstock card in the Herd screen.
- A Disposal action with methods, costs and turnaround, and an extend option only if the rules allow it.
- A separate cull card for healthy animals with its own gates.
- An explicit refusal when a dead animal is offered for sale, never a silent failure.
- A paired inbox result: `Deadstock: -$150 disposal` beside `Cull sale: +$835`.
- Accessible countdown text, icon-plus-word compliance states, signed costs and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mortality event card in the inbox | no | no | partial | Deaths surface as an alert line on the herd page's health tab (`src/_astro/src/components/game/animals-desk.tsx:1831-1851`, `:2086`) and in the generic Inbox readout (`src/_astro/src/components/play/inbox-card.tsx:72-178`); no dedicated card |
| Deadstock card with countdown | no | no | no | Only the raw `Disposal` engine slice: `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` (`src/farmbench/engine/observe-views.ts:1589-1620`, `src/_astro/src/components/game/market-desk.tsx:1339-1343`) |
| Compliance state (green/amber/red) | no | no | no | No visual state; the overdue notice exists in the engine (`src/farmbench/engine/predation.ts:1043-1045`) and the late fine is a constant (`src/farmbench/engine/livestock-husbandry.ts:1439`), but neither is projected |
| Dispose action with method costs | partial | partial | no | `husbandry_task task:dispose` accepts render or compost and charges $50 or $15 (`src/farmbench/tools/registry/animal-care.ts:677-790`), but no catalog entry exposes it; `manage_predation action:dispose` offers render/compost/bury at $18/$4/$6 (`predation.ts:98-121`, `:138-167`) as a specialist tool only |
| Extend disposal if allowed | no | no | no | No extend path in either dispose handler or the dashboard |
| Separate cull card for healthy animals | partial | partial | partial | `Culls` slice (`observe-views.ts:1554-1587`), the sale gate and `cull_livestock` (`animal-care.ts:980-1150`); no dedicated cull card |
| Deadstock sale refused explicitly | yes | yes | partial | The gate returns `DEADSTOCK_NOT_SALEABLE` (`src/farmbench/engine/livestock-sale-gate.ts:668-685`), the sale path rejects before cash (`src/farmbench/tools/livestock/registry-livestock.ts:2656-2685`), and the code has copy (`src/_astro/src/game/language.ts:40`) |
| Deadstock can never post revenue | yes | yes | partial | No sale path accepts a dead id (`registry-livestock.ts:2656-2685`); disposal always posts a cost (`animal-care.ts:737-751`) |
| Paired two-result inbox card | no | no | no | `Culls` and `Disposal` are two adjacent generic slices (`market-desk.tsx:1334-1343`) |
| Empty state "All animals accounted for" | no | no | no | Nothing renders it |
| Countdown as text, not only a bar | partial | partial | no | The alert message carries `${remaining}h remaining of ${deadlineHours}h` (`predation.ts:1145-1152`), but only for predation-registered herds and only in the health tab; the `Disposal` slice has no remaining hours (`observe-views.ts:1589-1620`) |
| AI herd-events view | no | no | partial | Decision trace groups `manage_livestock` under animals (`src/_astro/src/game/decision-trace.ts:13`, `:29`); no disposal reasoning |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No deadstock surface. The only readout is the generic `Disposal` slice in the Market desk (`market-desk.tsx:1339-1343`), which shows engine fields rather than a countdown, a compliance state or an action.
- The dispose verb is not in the guided catalog. `husbandry_task` is covered only by vaccinate/deworm/shear/bedding entries (`src/_astro/src/game/action-catalog.ts:595-634`), so its `task:dispose` branch is unreachable from the catalog; `manage_predation` is not in the catalog either (`action-catalog.ts` has no entry), and the only `dispose` entry is waste collection through `collect_waste` (`:826-832`).
- The `Disposal` slice's action button goes to the wrong place: `enablingTool: 'manage_livestock'` (`observe-views.ts:1615`) resolves to the first `manage_livestock` catalog entry, which is `Feed a herd` (`action-catalog.ts:391-400`; `openTool` picks the first match, `market-desk.tsx:932-941`).
- The deadstock refusal names a remedy the dashboard does not offer: `enablingTool` is `manage_livestock action:depopulate` (`livestock-sale-gate.ts:134`), but `depopulate` has no catalog entry (`src/_astro/src` has no match).
- Two disposal price authorities disagree: $50 render / $15 compost through `husbandry_task` (`animal-care.ts:737-751`) versus $18 render / $4 compost / $6 bury through `manage_predation` (`predation.ts:138-167`). A student who finds both is right to distrust the numbers.
- The countdown is incomplete. `deadlineHours` and `daysSinceDeath` are published (`observe-views.ts:1609-1614`), but the remaining hours live only in the alert message and are dropped as a structured field (`predation.ts:1151`; `herdAlerts` keeps id, message and tone, `src/_astro/src/game/herd-plan.ts:703-729`), and unregistered herds get no alert at all (`predation.ts:1102-1104`).
- No compliance banner. The overdue notice exists (`predation.ts:1043-1045`), but nothing flips a chip from amber to red or offers `Dispose now`.
- No paired result. A disposal debit and a cull credit on the same day are never shown together; `Culls` and `Disposal` are two unrelated slices (`market-desk.tsx:1334-1343`).
- The deadstock refusal is a code on a generic outcome, not a card that stays in the inbox with the deadline.
- No empty state and no history of past mortality events.
- Method choice has no preview: compost eligibility (fresh bedding within 30 days) is checked only at submit (`animal-care.ts:715-736`).
- The Inbox exposes raw JSON behind `Raw data` (`inbox-card.tsx:142-150`), and `OutcomeBanner` prints raw codes and `Open {enablingTool}` (`src/_astro/src/components/game/outcome-banner.tsx:552-561`, `:611-615`).

## Proposed UX

- **Mortality event card** in the inbox: animal tag and species, cause, day, `Dispose within 48 hours` with hours remaining as text and a thin bar, a compliance chip, and one primary `Handle disposal`.
- **Deadstock card** under Animals > Deadstock: header, cause, countdown, compliance chip (`Compliant` / `Disposal due in 12 hours` / `Overdue - a fine applies`) with a one-line action, method cards (`Compost $15 - needs a hot pile`, `Renderer $50 - collects tomorrow`) and a `Cost if late` line with the fine.
- **Disposal dialog**: method group, available day picker, one block showing method, cost, deadline remaining and the fine if the deadline passes, then Confirm.
- **Receipt stage** in the same dialog: animal, cause, method, cost posted and the compliance state after, then `Done`; it never closes into a toast.
- **Paired result card** in the inbox: `Deadstock -$150 disposal` and `Cull sale +$835` on two labelled lines for the same day, each linking to its own detail.
- **Cull card** stays separate: live animal header, cull reason, quote factors and gate chips; a dead animal never appears in it.
- **Refusal card**: offering a dead animal for sale from the herd board produces a card - `This animal is dead. Deadstock cannot be sold - dispose of it by day 214, 18:00` - with `Dispose`.
- **Empty state**: `No deadstock. All animals accounted for.`
- Primary flow: mortality card -> deadstock card -> method -> confirm -> receipt -> paired inbox result; the cull runs in its own dialog.

## Data and server needs

- Add `hoursRemaining`, `clearsDay`, a compliance state and the fine to the disposal slice (`observe-views.ts:1589-1620`), or project the alert's `deadlineHoursRemaining` (`predation.ts:1145-1152`).
- Expose the method menu and its costs before Confirm - and reconcile the husbandry table ($50/$15, `animal-care.ts:737-751`) with the predation table ($18/$4/$6, `predation.ts:138-167`) to one authority.
- Add a guided dispose verb (or expose `manage_predation`/`husbandry_task` in the catalog) so the action is reachable outside Manual.
- Fix or remove the `manage_livestock` enabling tool on the disposal slice, and give `depopulate` a real catalog action or a different remedy (`livestock-sale-gate.ts:134`).
- Publish the compliance state and the fine amount in the slice (`predation.ts:824-865` already computes the gate).
- Pair the disposal and cull ledger entries for the inbox card; both are already in the journal.
- Keep deadstock out of every cull list; the server refuses a dead id (`registry-livestock.ts:2656-2685`), but the `Culls` slice does not filter herds that contain dead animals (`observe-views.ts:1554-1587`).

## Accessibility

- Keyboard path: inbox card -> deadstock card -> method group -> day picker -> Dispose -> receipt; Escape closes with a discard guard and returns focus to the card; the cull keeps its own dialog.
- The countdown is text as well as a bar (`18 hours remaining`), and the compliance chip announces the word plus the action, not the colour.
- At 360 px the deadstock card stacks countdown, chip and method cards; the paired card keeps cost and revenue on separate labelled lines; no horizontal overflow.
- Costs carry their sign (`-$150`) and are repeated in the journal; money uses tabular figures.
- Reduced motion removes the alert pulse and the truck animation.
- Axe reports no serious or critical violations with the disposal dialog open; the countdown has a text alternative and the compliance state's accessible name is the word plus the action.

## Player mental model and learnability

- **Prerequisites:** the student owns animals and knows a dead animal cannot be sold.
- **Likely misconception:** a dead cow is just a cull with a different label. Deadstock is a disposal cost plus a deadline; a cull is a live sale with gates.
- **First success:** dispose of a dead animal before the deadline, clear the compliance chip, then sell a healthy cull separately and see the paired results.
- **Teaching order:** mortality event -> countdown -> methods and cost -> compliance states -> the separate cull path -> the contrast.
- **Safe practice:** the first mortality event is guided with no fine; attempting a deadstock sale produces an explicit refusal card, not a failure.

## Usability risks

- **Missing the disposal deadline** - prevention: hours remaining on the card and in the banner; recovery: `Dispose now` with the fine explained and kept in the journal.
- **Trying to sell deadstock** - prevention: disposal is the only action on a dead animal; recovery: an explicit refusal card stays in the inbox.
- **Confusing the two inbox results** - prevention: the paired card shows the minus and plus with words; recovery: each line links to its detail.
- **Assuming the fine is avoidable once overdue** - prevention: the amber warning before the deadline; recovery: the fine stays in the journal even after disposal (`livestock-husbandry.ts:1439`, `animal-care.ts:753-770`).
- **A method cost hidden until after Confirm** - prevention: each method card shows cost and turnaround; recovery: the receipt repeats the settled cost.
- **Trust risk - the overdue state read as disposed** - prevention: the chip stays `Overdue - a fine applies` until disposal posts; recovery: `Dispose now` clears it and the fine remains visible.
- **Trust risk - two different disposal prices** - prevention: one method-price authority in both dialogs; recovery: the receipt shows the posted amount and the journal repeats it.
- **The disposal button opening the wrong tool** - prevention: the slice's verb must map to a real disposal action; recovery: the deadstock card is the primary entry.

## Emotional experience and pacing

- **Before:** a sober moment - loss on the farm.
- **During:** practical urgency with a clear countdown.
- **After:** relief when compliant; a fair sting from a fine.
- **Peak and ending:** the disposal confirm is the peak; the paired inbox card (cost versus revenue) is the ending. Remove guilt: the card is procedural, not blaming.

## Juice and feedback moments

- **Mortality event card** (level 1): the card appears with animal, cause and day; reduced motion: same; sound: none.
- **Countdown** (level 1): the bar and the text shrink toward the deadline; reduced motion: text only; sound: none.
- **Compliance clears** (level 2): the chip flips from amber to Compliant after disposal; reduced motion: text change; sound: none.
- **Paired results** (level 2): the two-line contrast card stacks a cost and a revenue on the same day; reduced motion: static card; sound: none.

## Open questions

- Does the paired inbox card make the contrast memorable, or is it too clever?
- Should a fine ever happen in the tutorial, or only after a warned miss?
- Is the disposal cost better shown by method up front?

## Acceptance criteria

- [ ] A student can tell deadstock from a cull without reading internal codes.
- [ ] A student can complete the core task without reading a raw tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Disposal is the only action on a dead animal, and attempting a sale gives an explicit refusal.
- [ ] The deadline countdown and compliance state are visible at all times until disposed.
- [ ] An overdue disposal posts a fine and the card explains it.
- [ ] A healthy cull can be sold through the separate cull path and settles cash.
- [ ] The deadstock path never posts revenue in any screen or journal line.
- [ ] The two outcomes are distinguishable in the inbox at a glance.
- [ ] The method shows cost and turnaround before selection, and the deadline and fine are visible before Confirm.
- [ ] Disposal and the cull sale each end on their own in-dialog receipt.
- [ ] A test names the no-revenue rule: no deadstock path posts a positive cash line.

## Core dependencies (out of scope)

- Disposal deadlines, compliance penalties and method costs come from the waste/environmental system (`src/farmbench/engine/waste-system.ts:689-705`).
- Disease-control movement restrictions come from the herd-health system (`livestock-sale-gate.ts`).
- Cull pricing and gates come from the livestock engine (`animal-care.ts:980-1150`).
- Rendering contracts and biosecurity infrastructure depend on the building/catalog system.
