# Deadstock versus cull - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/47-deadstock-versus-cull-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Death, disposal cost, a 24-72 h compliance clock, a late fine, night compounding and the `DEADSTOCK_NOT_SALEABLE` refusal all exist in the engine, and disposal is a real `husbandry_task` duty; but the dashboard has no deadstock card, no countdown, no compliance state and no paired cost-versus-revenue inbox, and the refusal renders as a red failure with a next step that cannot be opened.

## What the prompt asks for

- Teach the difference sharply: deadstock is a cost and a compliance task; a live cull is a sale.
- Make the disposal deadline a visible countdown with consequences.
- Show compliance moving from compliant to at-risk to overdue, with what to do.
- Never offer a sale on a dead animal, and never let a dead animal post revenue.
- Keep the cull sale path clean and separate, with its own gates.
- A mortality event card in the inbox; a Deadstock card in the Herd screen; a Disposal action; a separate Cull card.
- Disposal method choice (compost, incinerate, render) with cost and turnaround.
- An explicit refusal card when a deadstock sale is attempted - never a silent failure.
- A two-result inbox card contrasting "-$150 disposal" with "+$835 cull sale" on the same day.
- An empty state: "No deadstock. All animals accounted for."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dead animal cannot be sold | yes | yes | n/a | `DEADSTOCK_NOT_SALEABLE` in the shared gate (`livestock-sale-gate.ts:672-688`) |
| Refusal shown as a guided card | no | no | no | Code is not in `HELD_CODES`, so it renders destructive "That did not go through" (`outcome-banner.tsx:20-30`, `69-83`) |
| Refusal names a next step | partial | partial | no | `enablingTool: 'manage_livestock action:depopulate'` (`livestock-sale-gate.ts:135-137`); `onOpenTool` matches exact tool names only (`GameScreen.tsx:1116-1119`) |
| Disposal action with method and cost | no | partial | no | `husbandry_task` supports `dispose` with render/compost (`animal-care.ts:340-352`, `645-710`); no catalog entry for it (`action-catalog.ts:354-390`) |
| Countdown to the disposal deadline | no | no | no | Deadline hours are computed (`observe-views.ts:1160-1178`) but rendered only as an engine slice count (`market-desk.tsx:726`) |
| Compliance state (compliant/at-risk/overdue) | no | no | no | `disposalClock` returns OK/LATE with fine (`livestock-husbandry.ts:1460-1520`); no viewer |
| Late fine explained | no | no | no | `LATE_DISPOSAL_FINE_CENTS` (`livestock-husbandry.ts:1453`) surfaces only as a cash change |
| Separate cull card | partial | partial | no | Herd page Sell tab (`animals-desk.tsx:730-744`); no distinct cull card |
| Paired cost-versus-revenue inbox | no | no | no | Inbox lists independent tool results (`inbox-card.tsx:1-120`); no pairing |
| Empty state | no | no | no | Herd board has no deadstock section to be empty (`animals-desk.tsx:937-994`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- Deadstock is invisible in the Herd page: deaths are herd `movements` (`observe-views.ts:1154-1157`) and the Health tab shows only the sale block from withdrawal clocks plus alerts (`animals-desk.tsx:711-721`); `saleBlock` never reads deadstock (`herd-plan.ts:625-652`), so a herd with a dead animal looks normal until a sale is refused.
- The disposal slice is thrown away visually: `slices.disposal` carries `herdId`, `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` and `enablingTool` (`observe-views.ts:1154-1185`), but `EngineSlice` collapses an array to "N rows" (`market-depth.tsx:594-611`, `market-desk.tsx:726`).
- The refusal is misclassified and unactionable: `DEADSTOCK_NOT_SALEABLE` is absent from `HELD_CODES` (`outcome-banner.tsx:20-28`), `CODE_TEXT` has no sentence for it (`language.ts:3-30`), and the next-step button cannot resolve `manage_livestock action:depopulate` because no action has that `toolName` (`GameScreen.tsx:1116-1119`), so the player sees "Next step: manage_livestock action:depopulate" as text.
- Disposal is not a first-class verb: only `husbandry-vaccinate`, `-deworm`, `-shear` and `-bedding` are catalog actions (`action-catalog.ts:354-390`), and the `dispose` catalog id is `collect_waste` for manure/compost (`action-catalog.ts:574-581`), not deadstock.
- No countdown or compliance banner anywhere: `deadStockDeadlineHours` and the compounding clock (`livestock-husbandry.ts:1523-1600`) have no surface, so an overdue carcass is discovered only when a fine posts.
- No paired inbox contrast: the inbox is a flat list of informational results (`inbox-card.tsx:1-120`), and the journal receipt shows one code sentence per call (`journal-panel.tsx:166-187`).
- The deadstock refusal cannot be retried from the card because it stays in the transient outcome area, not in a persistent inbox entry.

## Proposed UX

- **Deadstock card** on the Herd page Home (and a `Deadstock` badge on the herd row): animal tag, species, cause, death day, a countdown bar with text ("18 h of 48 h remaining"), the compliance chip (`Compliant` green / `Due soon` amber / `Overdue` red) and a one-line action per state.
- **Disposal dialog** from the card: method cards `Render $25`, `Compost $10 (needs a hot pile)`, each with cost, turnaround and the deadline effect; a confirm that posts the cost and flips the chip to `Compliant`. Compost shows the cold-pile refusal before confirm (`animal-care.ts:690-710`).
- **Compliance banner** across the top of the herd page when any death is outstanding, with hours remaining and the fine at stake, not just the word.
- **Explicit refusal card**: a persistent amber card in the inbox when a deadstock sale is attempted - "This animal is dead. Deadstock cannot be sold; dispose of it by day 214, 18:00." with `Dispose now` and `Read the rule`. Never red failure, never a silent no-op.
- **Paired results card**: when a disposal and a cull settle on the same day, stack them: "Deadstock -$25 disposal" above "Cull sale +$835", each linking to its own detail, with a one-line lesson ("one costs, one earns").
- **Cull card** kept separate: live animal header, cull reason, quote factors and gates (see the cull report), never sharing a panel with the deadstock card.
- **Primary flow**: mortality event -> deadstock card -> countdown/compliance -> disposal dialog -> cost posted and chip clears -> (separately) cull card -> sale -> paired inbox comparison.

## Data and server needs

- Promote `slices.disposal` into a typed `desks.sales.disposal` view (`protocol.ts:808-810`) including `herdId`, `deathDay`, `deadlineHours`, `hoursRemaining`, `disposed`, `daysSinceDeath`, `severity` and `enablingTool`.
- Project per-herd deadstock status into the herd observation: outstanding deaths, deadline, compliance state and fine at stake from `disposalClock`/`staleDisposalClock` (`livestock-husbandry.ts:1460-1600`).
- Add `DEADSTOCK_NOT_SALEABLE` to `HELD_CODES` and `CODE_TEXT`, and make the enabling tool resolvable (`manage_livestock` with a preselected `action=depopulate`, or a dedicated `dispose_deadstock` action).
- Add a guided `dispose-deadstock` catalog entry bound to `husbandry_task` with `fixedArgs: { task: 'dispose' }` and method inputs (`action-catalog.ts:354-390`).
- Persist a refusal entry in the inbox with the herd id, attempted tool and numbers so it survives the turn (`InboxEntryView`, `protocol.ts`).
- Pair settlement entries by day and herd in the inbox projection so the contrast card can be built without client guessing.

## Accessibility

- The countdown is text first ("18 hours remaining") with the bar as decoration; compliance uses icon + word + colour.
- Costs always show a sign and a currency unit (-$25) and repeat in the journal.
- The refusal card is `role="alert"` with the full sentence as its accessible name; the disposal dialog traps focus and returns it to the card.
- Keyboard path: herd row -> Deadstock card -> Dispose -> method -> confirm; the paired card is an ordered list with each result a link.
- Reduced motion removes the alert pulse and the countdown animation; the text remains authoritative.

## Player mental model and learnability

- **Prerequisites:** the student owns animals, knows a dead animal is not a product, and has seen a treatment withdrawal block a sale.
- **Likely misconception:** a dead cow is just a cull with a different label; deadstock is a disposal cost plus a deadline, while a cull is a live sale with gates.
- **First success:** dispose of a dead animal before the deadline, watch the chip clear, then sell a healthy cull and read the paired inbox card.
- **Teaching order:** mortality event -> countdown -> disposal method and cost -> compliance states -> the separate cull path -> the contrast.
- **Safe practice:** the first mortality event is guided with no fine; attempting a deadstock sale yields an explicit refusal card, not a failure.

## Usability risks

- **Missing the disposal deadline** - prevention: hours remaining on the card and in the banner from the moment of death; recovery: `Dispose now` with the fine explained and kept in the journal.
- **Trying to sell deadstock** - prevention: disposal is the only primary action on a dead animal and the sell action is disabled with a reason; recovery: the refusal card stays in the inbox with `Dispose now`.
- **Confusing the two inbox results** - prevention: the paired card labels "-$25 disposal" and "+$835 cull" on separate lines with different signs; recovery: each links to its own detail.
- **Assuming the fine disappears after disposal** - prevention: an amber warning before the deadline; recovery: the fine line stays in the journal after disposal, marked `already posted`.

## Emotional experience and pacing

- **Before:** a sober moment - loss on the farm, kept procedural rather than dramatized.
- **During:** practical urgency with a clear countdown and a method choice.
- **After:** relief when compliant; a fair, explained sting when a fine posts.
- **Peak and ending:** the disposal confirm is the peak; the paired card (cost versus revenue) is the ending. Remove guilt: the card states facts and the next action, never blame.

## Juice and feedback moments

- **Mortality event card** (level 1): the card appears with animal, cause and day; reduced motion: same; sound: none.
- **Countdown** (level 1): the text and bar shrink toward the deadline; reduced motion: text only; sound: none.
- **Compliance clears** (level 2): the chip flips from amber to `Compliant` after disposal; reduced motion: text change; sound: none.
- **Paired results** (level 2): the two-line contrast card stacks a cost and a revenue on the same day; reduced motion: static card; sound: none.

## Open questions

- Does the paired inbox card make the contrast memorable, or is it too clever?
- Should a fine ever happen in the tutorial, or only after a warned miss?
- Is disposal cost better shown by method up front, or only inside the dialog?

## Acceptance criteria

- [ ] A student can tell deadstock from a cull without reading internal codes.
- [ ] Disposal is the only primary action on a dead animal, and attempting a sale gives an explicit refusal.
- [ ] The deadline countdown and compliance state are visible until disposed.
- [ ] An overdue disposal posts a fine and the card explains it.
- [ ] A healthy cull can be sold through the separate cull path and settles cash.
- [ ] The deadstock path never posts revenue in any screen or journal line.
- [ ] The two outcomes are distinguishable in the inbox at a glance.

## Core dependencies (out of scope)

- Disposal deadlines, severity bands, fines and method costs come from the waste/environmental and husbandry systems (`livestock-husbandry.ts:1453-1600`, `care.ts:128-133`).
- Disease-control movement restrictions come from the herd-health system.
- Cull pricing and gates come from the livestock engine (`livestock-sale-gate.ts:123-143`).
- Rendering contracts and biosecurity infrastructure depend on the building/catalog system.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Deadstock is invisible in the Herd page: deaths are herd `movements` (`observe-views.ts:1154-1157`) and the Health tab shows only the sale block from withdrawal clocks plus alerts (`animals-desk.tsx:711-721`); `saleBlock` never reads deadstock (`herd-plan.ts:625-652`), so a herd with a dead animal looks normal until a sale is refused.
  - The disposal slice is thrown away visually: `slices.disposal` carries `herdId`, `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` and `enablingTool` (`observe-views.ts:1154-1185`), but `EngineSlice` collapses an array to "N rows" (`market-depth.tsx:594-611`, `market-desk.tsx:726`).
  - The refusal is misclassified and unactionable: `DEADSTOCK_NOT_SALEABLE` is absent from `HELD_CODES` (`outcome-banner.tsx:20-28`), `CODE_TEXT` has no sentence for it (`language.ts:3-30`), and the next-step button cannot resolve `manage_livestock action:depopulate` because no action has that `toolName` (`GameScreen.tsx:1116-1119`), so the player sees "Next step: manage_livestock action:depopulate" as text.
  - Disposal is not a first-class verb: only `husbandry-vaccinate`, `-deworm`, `-shear` and `-bedding` are catalog actions (`action-catalog.ts:354-390`), and the `dispose` catalog id is `collect_waste` for manure/compost (`action-catalog.ts:574-581`), not deadstock.
  - No countdown or compliance banner anywhere: `deadStockDeadlineHours` and the compounding clock (`livestock-husbandry.ts:1523-1600`) have no surface, so an overdue carcass is discovered only when a fine posts.
  - No paired inbox contrast: the inbox is a flat list of informational results (`inbox-card.tsx:1-120`), and the journal receipt shows one code sentence per call (`journal-panel.tsx:166-187`).
  - The deadstock refusal cannot be retried from the card because it stays in the transient outcome area, not in a persistent inbox entry.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
