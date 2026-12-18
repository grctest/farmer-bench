# Fence - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-05-fence.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the level of vocabulary and aggregate security readouts, but not as a fence asset flow. The Security desk publishes perimeter theft exposure, deterrence factor, gate uplift and failed-asset ids (`src/_astro/src/components/game/security-desk.tsx:601-608`, `:736-748`), a `FENCE_DOWN` explanation exists (`src/_astro/src/game/language.ts:211-212`), `fence_check` is humanised as "Check fences" (`src/_astro/src/game/tool-labels.ts:38`), buying a fence is a Shop chore (`src/_astro/src/game/action-catalog.ts:1091`), and fences appear in the Water desk's infrastructure record search (`src/_astro/src/components/game/water-desk.tsx:2128-2132`). There is no fence row with condition/140-day clock/failed state, no pasture-assignment sheet that names the refusing fence, no `Fix fence` link, no repair work-order preview, no theft/breakout receipt with a deterrence breakdown, and no AI `Boundary watchlist`.

## What the prompt asks for

- Fence condition and 140-day inspection rhythm visible, with a clear failed state.
- Failed fence consequences: pasture assignment refused, animals exposed, theft loss up.
- Repair work order with crew, materials and time; containment restored visibly.
- Weigh fencing cost against a breakout or theft.
- NAV and storm damage consistent with the rest of infrastructure.
- Guided Farm: `Livestock and security` group with fence rows; failed-fence banner naming the pasture; Deadline-wall inspection.
- Manual: `More tools -> Infrastructure` with inspect/repair/construct and pasture/animal service panel.
- AI cockpit: `Boundary watchlist` with condition, due day, exposure and model calls.
- Pasture assignment sheet: pasture, herd, capacity, fence status, `Fix fence` link; repair sheet with crew/materials/days/cost and `Restores: Pasture 2, Herd 4`.
- Theft receipt with deterrence breakdown and fence contribution; breakout receipt leading with recovery steps.
- Accessibility: condition number+word, refusal banner keyboard reachable, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fence row with condition / failed state | no | partial | no | no fence card in `security-desk.tsx:592-756`; generic records search `water-desk.tsx:2128-2132` |
| 140-day inspection clock | no | no | no | no fence-specific projection |
| Pasture assignment refusal names fence | no | partial | no | `FENCE_DOWN` copy only `language.ts:211-212` |
| `Fix fence` link on refusal | no | no | no | no pasture assignment sheet surfaced |
| Repair work order with materials | no | partial | no | no infrastructure repair deal lines `action-summary.ts:466-483` |
| Theft exposure readout | partial | partial | no | `security-desk.tsx:736-748` |
| Theft receipt with deterrence breakdown | no | partial | no | inbox theft notes list `security-desk.tsx:776-778`, `:1001-1007` |
| Breakout receipt with recovery steps | no | partial | no | no structured breakout projection |
| Buy fence / check fence | partial | partial | no | `action-catalog.ts:1091`; `tool-labels.ts:38` |
| NAV single-posted line | no | no | no | no fence value projection |
| Deadline-wall inspection | no | no | no | generic list `evidence-lists.tsx:484-525` |
| AI boundary watchlist | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No fence asset card.** `GateAccessCard` is the only structured security asset card (`security-desk.tsx:592-756`) and it reads `infrastructure['gates']`, not fences; the Water desk search can find fence records (`water-desk.tsx:2131`) but renders them as generic kind/id rows with no condition or due day.
- **Refusal is copy, not a flow.** `FENCE_DOWN` says "Repair it before moving animals in" (`language.ts:211-212`) but no pasture assignment sheet exists to show capacity, fence status or a `Fix fence` link before the refusal.
- **No deterrence breakdown per event.** The Security desk shows aggregate exposure/deterrence factors (`security-desk.tsx:736-748`) and a list of inbox theft notes (`security-desk.tsx:1001-1007`) but no receipt that attributes a theft loss to the fence's contribution.
- **No repair/materials preview.** `actionSummaryLines` has no fence/infrastructure case (`action-summary.ts:466-483`), so crew, materials, days, cost and reopened pastures are not shown.
- **No 140-day clock or status word** on any surface; the concept is absent from the projected security slice.
- **No NAV or storm line** for a fence, and **no AI boundary watchlist** (`AIScreen.tsx:432`, `log-panel.tsx:239`).

## Proposed UX

- **Livestock and security group** on the Security desk (`office-dialog.tsx:281`): a `Fence F-3` row with condition number + word + shape, `Inspect in 9 days · due day 149`, `Serves: Pasture 2, Herd 4`, last inspected and a theft-exposure chip labelled `exposure` with a dollar-estimate tooltip.
- **Pasture assignment sheet**: pasture, herd, capacity, fence status per pasture and a `Fix fence F-3` link when refused; the picker shows a pasture's capacity and fence state so a refused choice is visible before it is made (reuse `entity-options.ts:374-456` pickers).
- **Repair sheet** reuses the action dialog (`action-dialog.tsx:471-505`): crew, materials (bounded whole-number quantity with unit), days, cost, condition after and `Restores: Pasture 2, Herd 4`.
- **Receipts**: theft receipt with each deterrence factor including the fence's contribution; breakout receipt leading with recovery steps (repair, round up, assign, check predation) and the fence condition at the time; both stay open until dismissed.
- **Failure copy** becomes plain sentences with next actions: `Pasture assignment refused - Fence F-3 failed`, `Animals are out`, `Not enough cash`, `Overdue inspection`, `Pledged asset`.
- **Guided / Manual / AI**: Manual exposes the same actions in `More tools -> Infrastructure`; AI gets a level 0-1 `Boundary watchlist` row per fence.

## Data and server needs

- Publish fence assets with condition, inspection period, due day, status word, served pastures/herds and theft-exposure contribution; the security slice currently exposes only perimeter aggregates (`security-desk.tsx:601-608`).
- Publish a pasture-assignment check result with a structured refusal reason and an enabling repair action id.
- Publish a repair quote with crew, materials, days, cost, condition after and restored pastures.
- Publish a theft/breakout receipt with a deterrence breakdown (fence contribution alongside other factors) and a documented recovery path.
- Publish the fence's NAV delta once and a capped storm damage receipt from one engine authority.
- Redaction: asset and herd ids in disclosures; visible copy uses pasture/herd names and dollars.

## Accessibility

- Condition is number + word + shape; add the word to `MetricGauge`'s accessible name (`game-ui.tsx:138-202`).
- Refusal banner is keyboard reachable and announced (`role="alert"`); `Fix fence F-3` names the fence in its accessible name.
- Pasture lists have text alternatives; amounts and days use tabular figures and separators.
- Keyboard path card -> pasture sheet -> repair -> confirm; Escape with discard guard (`action-dialog.tsx:446-463`) and focus returns to the card.
- Reduced motion keeps the state update (`global.css:216`).
- At 360 px the fence card and pasture lists stack; `Repair`, `Assign`, `Fix fence` keep 44 px targets; axe clean with the refusal banner open.

## Player mental model and learnability

- **Prerequisites:** a pasture is assigned to a herd and animals can break out or be stolen.
- **Likely misconception:** a fence that looks intact is secure. Condition and the 140-day clock decide; the card must show condition, due day and last inspected together - none is shown today.
- **First success:** assign a herd to Pasture 2 after a repair and watch the refusal banner clear and the exposure chip improve.
- **Teaching order:** pasture refusal, fence condition and clock, repair work order, storm damage, theft receipt.
- **Safe practice:** a starter pasture whose fence can fail without losing animals; no such tutorial exists today.

## Usability risks

- **Ignoring the overdue chip until a pasture is refused** - prevention: Deadline wall and fence row show due day; recovery: refusal banner links straight to repair.
- **Reading a theft loss as a bare number** - prevention: receipt breaks out the fence's contribution; recovery: reopen from Records/Inbox.
- **Repairing the wrong boundary asset** - prevention: card names served pastures/herds; recovery: preview lists `Restores: Pasture 2, Herd 4`.
- **Trust risk - exposure chip read as certainty or a missing value as zero** - prevention: label it `exposure`, show `Not published` when absent; recovery: theft receipt lists known factors.
- **Breakout receipt reading as blame** - prevention: lead with recovery steps and the condition at the time; recovery: repair and round-up are one path.

## Emotional experience and pacing

- **Before:** quiet stewardship - the boundary is yours to check.
- **During:** focused tension when a storm or overdue chip threatens the herd, with repair cost in view; decisions stay at level 1 (`juice.ts:11-16`).
- **After:** relief when containment is restored; honesty, not blame, if a breakout happened.
- **Peak and ending:** the repair completing and herd moving back in is the peak; the theft/breakout receipt is the ending and must read as a lesson.

## Juice and feedback moments

- **Pasture assignment refused** (level 1): banner pins with fence id and `Fix fence` link; reduced motion: same, no slide; sound: none.
- **Repair completes** (level 2): condition bar refills and exposure chip steps down; reduced motion: instant; sound: soft hammer thunk, opt-in.
- **Breakout receipt** (level 3): animals appear back in the pasture and the cost line settles; reduced motion: final values; sound: none.

## Open questions

- Does a failed fence stop every pasture assignment, or only the pastures it serves?
- Would a student understand theft exposure better as a percentage or expected dollars per week?
- Should the breakout receipt lead with cost or with recovery steps?

## Acceptance criteria

- [ ] A student can inspect and repair a fence without reading a tool name, JSON or an id.
- [ ] Every expensive action has a preview and confirmation.
- [ ] Inspection, storm, theft, breakout and repair results appear in the journal/inbox and are inspectable.
- [ ] A student can explain how a failed fence affects animals and theft risk.
- [ ] A pasture refusal names the fence and offers a fix.
- [ ] Repair visibly restores containment and improves exposure.
- [ ] The 140-day clock and condition are visible.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing; missing values read `Not published`.
- [ ] At 360 px the card and pasture lists stack and axe is clean.
- [ ] A test would fail if a repaired fence still refused the same pasture.

## Core dependencies (out of scope)

- Pasture-assignment refusal and theft uplift from fence condition are engine-owned (`security-desk.tsx:736-748` reads perimeter factors).
- Breakout, predation and recovery paths need engine state.
- Storm damage and NAV pricing come from one engine authority.
- The 140-day clock, inspection risk and seeded outcomes are engine rules.
- Fence assets with condition and served pastures must be published before the card can render them.
