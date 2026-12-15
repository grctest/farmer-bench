# Compost windrow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-04-compost-windrow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Compost tab shows real windrow cards with turns, cure progress, temperature and feedstock, and the engine enforces the three-turn, seven-day, sixty-day ritual with a 55% finished share and a twelve-windrow cap; but there is no yard header, no build-from-mass control, no stop, no finished-mass estimate before curing, no progress ring, and the apply step drops into a generic form with no gates or receipt.

## What the prompt asks for

- Make composting a process, not a button: build, turn three times, cure sixty days, then apply.
- Show the payoff: roughly half the raw mass becomes finished compost and the field nutrients it credits.
- Teach the trade-off between quick raw spreading and slow, higher-value compost.
- Manage up to twelve windrows as a small yard, each with its own stage and clock.
- Keep labour visible: turns and hauling are work orders even when the wage is small.
- Keep the same setback and winter gates on the final application as any manure.
- Guided Farm: a Compost yard card in the Manure hub, windrow cards with turn and cure progress, a suggestion when ready to apply, an inbox card when a cure completes.
- Manual: More tools > Manure > Compost (build, turn, apply); the windrow picker; Records > Barn > Compost.
- AI cockpit: the model's build/turn/apply schedule and the finished mass it produced.
- Controls: a bounded build mass defaulted to the full batch, an apply rate bounded by the field cap, and a Stop that requires a reason and states the outcome.
- Screens: a yard grid of up to twelve cards with a stage chip, a progress ring, days remaining and estimated finished kg; a windrow detail timeline; an apply dialog; an inbox card; an empty state.
- Feedback: raw mass consumed, expected finished mass and days to ready before building; gates and nutrient credit before applying; a receipt with per-nutrient credits and a Stop receipt that states what happened to the mass.
- Accessibility: rings paired with text, stage chips as words, keyboard-navigable yard, tabular figures, reduced motion, 360 px single column, axe-clean ring names that match visible text.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compost yard with windrow cards | partial | yes | partial | `CompostPanel` (`manure-desk.tsx:469-620`); stage chip `turns N/3`, `curing`, `ready to apply` (`527-541`) |
| Up to twelve windrows as a yard | no | no | - | Engine cap `MAX_COMPOST_WINDROWS = 12` (`manure-storage.ts:111`); the panel shows no count or cap, only a grid (`manure-desk.tsx:504-611`) |
| Progress ring with days remaining | no | partial | - | Text only: `Turns N/3 · cure N/60 days` (`manure-desk.tsx:546-551`), `Next turn in N days` (`558-564`) |
| Build from stored mass, bounded and defaulted | no | partial | - | The facility `Compost` button opens `manage_manure` with `action: pile` and facility id (`manure-desk.tsx:298-314`); feedstock kg is typed in the generic form (`registry/manure-storage.ts:216-241`) |
| Turn with the seven-day interval | partial | partial | - | `Turn` is disabled until due with a title explaining the interval (`manure-desk.tsx:565-588`); the engine refuses with `PREREQUISITE` under 7 days (`manure-storage.ts:949-953`) |
| Cure clock that cannot stall unseen | partial | partial | - | The card prints `cure starts after the last turn` (`manure-desk.tsx:546-551`) while the displayed cure days are age since build (`manure-plan.ts:241-244`), matching the engine's age-since-build rule (`manure-storage.ts:645-650`) |
| Finished-mass estimate before Ready | no | no | - | Engine sets `finishedKg` at build (`manure-storage.ts:920-921`); the UI prints `finished kg: not published until cured` (`manure-desk.tsx:552-557`) |
| Apply with setback and winter gates | partial | partial | no | `Apply compost` opens `manage_manure` with `action: apply` and windrow id (`manure-desk.tsx:589-606`); the engine checks setbacks and winter (`manure-storage.ts:1007-1096`) but the UI shows no gates before the form |
| Stop a windrow with a stated outcome | no | no | - | No `Stop` control, and no engine stop action exists (`registry/manure-storage.ts:98-281`) |
| Labour visible | no | partial | - | Turns charge 1.5 owner hours (`registry/manure-storage.ts:31-78,229-255`); no hours or wage line is shown, and `OWNER_HOURS_EXCEEDED` arrives as a form error |
| Inbox card when a cure completes | no | no | - | Engine alert `manure:cured:<id>` exists (`manure-storage.ts:1245-1253`); it reaches the WasteBoard alert list, not an inbox card |
| Suggestion when ready to apply | no | - | - | Only the in-panel line `N windrows ready to apply` (`manure-desk.tsx:612-617`); no suggestion surface |
| AI cockpit: schedule and finished mass | - | - | no | Manure tools are grouped by domain with no quantities (`decision-trace.ts:3-20`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The ritual is not explained.** Nothing states `3 turns, 7 days apart, then 60 days cure, about 55% back`; the constants exist in `manure-plan.ts:172-177` and `manure-storage.ts:102-104` but the card only implies them.
- **The payoff is hidden on purpose.** `finishedKg` is known and displayed as `not published until cured` (`manure-desk.tsx:552-557`), which withholds a settled-ish estimate rather than labelling it an estimate.
- **The cure copy is wrong.** `cure starts after the last turn` (`manure-desk.tsx:546-551`) does not match `ageDays` from build (`manure-plan.ts:241-244`; `manure-storage.ts:645-650`).
- **No yard header.** `12 of 12` is never shown; Build is only disabled by a late `RECORD_CAP_EXCEEDED` from the engine (`manure-storage.ts:883-885`).
- **No stop and no mass outcome.** The engine has no stop path, so the prompt's "explain what happens to the mass" cannot be satisfied from the UI.
- **Build is amount-blind.** The button carries no feedstock default, no available mass and no expected finished mass (`manure-desk.tsx:298-314`).
- **Apply has no pre-commit gates.** The player is sent to the generic form; the windrow's finished kg, the field's setbacks and the winter status are not shown together (`manure-desk.tsx:589-606`).
- **The raw windrow id is the card title** (`manure-desk.tsx:526`), and the temperature is the most prominent number (`542-544`).
- **No receipt.** Apply ends in the form; the desk keeps no per-nutrient credit or cost line (`manure-spread-wizard.tsx:119-148`).

## Proposed UX

- **Compost yard header**: `Compost yard · 4 of 12 windrows · 2 ready to apply`, with `Build windrow` and a short ritual line `3 turns · 7 days apart · 60 days cure · ~55% finished`.
- **Windrow card**: a name (`Windrow 4`), a stage chip (`Turning 2/3`, `Curing 18/60`, `Ready`), a progress ring paired with the same sentence, `finished est. 1,710 kg`, `temperature 51 °C`, `next turn in 3 days`, and actions `Turn`, `Apply`, `Stop`.
- **Build sheet**: feedstock bounded by stored kg, default the full batch; `consumes 3,000 kg · expect ~1,650 kg finished · ready in ~81 days`, each estimate labelled; `Build`.
- **Turn**: one action, with the owner-hours cost stated (`1.5 h`) and the interval countdown; if the day's hours are exhausted, the reason names `end day` instead of a bare error.
- **Apply dialog**: windrow (finished kg), field picker with water/house setbacks and winter status as pass/fail rows, nutrient credits per N/P2O5/K2O, cost, `Apply`.
- **Stop sheet**: a reason from a short list plus a note, and a preview `1,650 kg finished returned to storage, 1,350 kg lost to cure` before confirming.
- **Inbox card** on cure: `Windrow 4 finished curing - ready to apply`, with `Apply` and `View yard`.
- **Receipt** after apply: field, finished kg, per-nutrient credits, cost, efficacy if below 1, `Do another`, `Done`.
- **AI cockpit** card: build/turn/apply calls with feedstock, finished mass and credits.

## Data and server needs

- Publish the yard cap, the turn interval and the cure target in `ManureDeskView` (or read them from the same shared constants) so the UI never guesses (`manure-storage.ts:102-112`).
- Publish per-windrow labour hours and the owner-hour band so the turn cost is visible before the click (`registry/manure-storage.ts:31-78`).
- Add a stop/abandon action in the engine that returns or writes off mass with a recorded reason; the UI cannot invent it.
- Project per-field setbacks and winter status into `TurnContext.fields` for the apply gates (`observe.ts:367-392`; `registry/manure.ts:563-580`).
- Return the apply result with credits, cost and efficacy in a receipt shape; the engine already returns `nutrients`, `efficacyFactor`, `finishedKg` and `lostKg` (`manure-storage.ts:1143-1151`).
- Keep turns, cure days, finished share and cap engine-side; the UI displays them.

## Accessibility

- Progress rings must carry the same sentence as their accessible name (`Turn 2 of 3 - 18 days curing`), and stage chips are words, not colours.
- The yard grid should be arrow-navigable, and each card's `Turn`/`Apply`/`Stop` should be Tab-reachable in that order.
- The apply sheet should focus the field picker, close on Escape with a discard guard, and return focus to the windrow card.
- kg and days use tabular figures; reduced motion stops the steam animation while the counters update.
- Twelve cards reflow to one column at 360 px with 44 px targets and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student has hauled manure once and knows compost is a slow, processed form of it.
- **Likely misconception:** turning is optional maintenance. The card must show three required turns and a cure clock that is visibly gated, so the sequence reads as the process.
- **First success:** build one windrow, turn it once, and see the stage chip move from `Turning 1/3` to `Turning 2/3`.
- **Teaching order:** build, turn three times, cure sixty days, apply, then juggling several windrows.
- **Safe practice:** the build sheet shows what is consumed before confirming, and a refused apply keeps the windrow intact.

## Usability risks

- **Letting the cure clock stall unnoticed** - prevention: the card reads `needs a turn - cure paused` and sits in the plan queue; recovery: `Turn now` resumes the sequence.
- **Overbuilding the yard** - prevention: the header shows `12 of 12` before Build is enabled; recovery: `Apply or stop one` frees a slot.
- **Applying compost without checking the gates** - prevention: the apply dialog shows setbacks, winter status and credits like any manure spread; recovery: choose another field with the windrow kept.
- **Trusting the finished-mass estimate as final** - prevention: it is labelled `est.` until Ready; recovery: the receipt posts the actual credited nutrients.
- **A cure clock read as zero while paused** - prevention: `paused - needs a turn`, never `0 days`; recovery: `Turn now` resumes and the card says so.
- **A Build button disabled by a full yard with no reason** - prevention: the header sentence is repeated on the button; recovery: apply-or-stop actions sit beside it.
- **A turn refused for owner hours with no path** - prevention: the hours cost and remaining band are shown before the click; recovery: the error names `end day` and the chore can be deferred.

## Emotional experience and pacing

- **Before:** curiosity about turning waste into something the field wants.
- **During:** a patient craft rhythm - turn, wait, turn, watch the cure counter.
- **After:** satisfaction when a Ready windrow empties into a field and the journal records the credit.
- **Peak and ending:** applying the first finished compost is the peak; a full yard of Ready windrows is the ending.

## Juice and feedback moments

- **Turn** (level 1): the ring advances and the curing text refreshes; reduced motion: static text update; sound: pitchfork scrape, opt-in.
- **Cure complete** (level 2): the stage chip changes to Ready and the inbox card arrives; reduced motion: instant chip change; sound: soft chime, opt-in.
- **Apply finished compost** (level 2): the windrow empties and the field nutrient card fills; reduced motion: both update at once; sound: none.
- **First finished compost** (level 3, milestone): the yard header marks `1 composted` once; reduced motion: static badge; sound: soft chime, opt-in.

## Open questions

- Twelve windrows: is that comprehensible at a glance, or does it need grouping by stage?
- Does a turn reminder need to be automatic, or is the plan-queue pin enough?
- How should the game explain that compost is worth more per field than raw spreading without hiding the time cost?

## Acceptance criteria

- [ ] A student can build, turn, cure and apply a windrow without reading JSON or a tool name.
- [ ] The three turns and the cure days are visible and must complete before applying.
- [ ] The finished mass and nutrient credit are previewed and then posted.
- [ ] The yard is bounded and a full yard says so.
- [ ] Application obeys the same setbacks and winter gate as raw manure.
- [ ] A stopped or interrupted windrow is explained without losing the player's place.
- [ ] No raw tool name, windrow id or field id appears on the yard or the apply dialog; entities are pickers with labels.
- [ ] The build mass and apply rate are bounded, unit-labelled and defaulted, and the finished-mass estimate is labelled until Ready.
- [ ] The deal - raw mass consumed, expected finished mass, gates and nutrient credit - is visible before confirming, and an apply ends in an in-dialog receipt.
- [ ] Twelve cards reflow to one column at 360 px with no horizontal overflow, and each progress ring's accessible name matches its visible text.

## Core dependencies (out of scope)

- Turns required, cure days, finished share and the windrow cap are engine constants.
- Whether turn and cure labour is charged and capacity-gated is engine behaviour; the UI shows the labour it is told about and never promises a charge that is not enforced.
- A stop/abandon action and a per-application rate cap are not in the engine today; the UI cannot invent them.
- Nutrient effect on soil and setback rules are engine; the UI displays them.
