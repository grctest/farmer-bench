# Compost windrow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-04-compost-windrow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported. The engine can build, turn and apply windrows, but the dashboard's only compost surface is a one-line summary that cannot match a windrow record, and there is no yard, stage, clock or turn prompt anywhere.

## What the prompt asks for

- Composting as a process, not a button: build, turn three times, cure sixty days, then apply.
- The payoff shown: roughly half the raw mass becomes finished compost and the field nutrients it credits.
- The trade-off taught between quick raw spreading and slow, higher-value compost.
- Up to twelve windrows managed as a small yard, each with its own stage and clock.
- Labour visible: turns and hauling are work orders even when the wage is small.
- The same setback and winter gates on the final application as any manure.
- Yard grid, windrow detail, apply dialog, cure-complete inbox card and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build a windrow from stored mass with expected finished mass | no | partial | partial | `manage_manure action:pile` (`manure-storage.ts:208-232`); a generic form field, no preview |
| Yard of up to twelve windrows with stage chips and clocks | no | no | no | cap is engine-only (`manure-storage.ts:111`); the desk has no yard |
| Turn when prompted (three turns, cure clock) | no | partial | partial | `action:turn` exists (`manure-storage.ts:233-252`); no prompt, no `0/3` display |
| Cure sixty days and show days remaining | no | no | no | `COMPOST_CURE_DAYS` and the Night cure sweep (`manure-storage.ts:102-105`, `626-690`) are not surfaced |
| Apply finished compost with gates | no | partial | partial | `applyFinishedCompost` (`manure-storage.ts:984-1160`); the form shows no setback or winter gate |
| Stop a windrow and explain the mass | no | no | no | no stop action exists in the tool switch (`manure-storage.ts:97-286`) |
| Warnings: turn overdue, yard full, gates, winter | no | partial | partial | `manureAlerts` emits `turn_due` and `cured` (`manure-storage.ts:1212-1235`); only raw alert lists in the journal |
| Inbox card when curing completes | no | no | no | no typed inbox entry; the generic inbox lists notices (`journal-panel.tsx:119-124`) |
| Empty state for no windrows | no | no | n/a | the desk's only empty copy is "No manure or nutrient records match" (`manure-desk.tsx:311-314`) |
| Mass and nutrient credit recorded after apply | no | partial | partial | journal receipt has tool codes only (`journal-panel.tsx:158-190`) |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The compost summary never renders.** `compostStatus` requires a record kind matching `/compost/i` (`manure-plan.ts:130`), but a windrow is stored under `manureStorage.windrows[]` and arrives as kind `windrow` (`src/_elysia/app/src/sessions/records.ts:77-92`). The line at `manure-desk.tsx:279-285` is therefore dead, and even if it matched it would show only `?` placeholders for turns and curing.
- **No yard and no stage.** There is no card per windrow, no `Building / Turning 1-3 / Curing / Ready` chip, no progress ring with text, and no days-remaining readout. The windrow fields (`turnCount`, `temperatureC`, `cured`, `finishedKg`, `lostKg`, `labourHours`) exist in state (`manure-storage.ts:126-149`) but are never selected or shown.
- **No turn prompt or pause explanation.** The engine refuses a turn within seven days with code `PREREQUISITE` (`manure-storage.ts:935-982`), and the generic error text becomes "Prerequisite." (`language.ts:32-38`). The player is never told "needs a turn - cure paused" or when the next turn is allowed.
- **Turns are not capped at three.** `turnCompost` increments `turnCount` without a maximum (`manure-storage.ts:960-967`); curing only requires `>= 3`. A UI that promises "max three" would contradict the engine.
- **Cure labour and cost are invisible.** When a windrow cures, the Night sweep charges cure hours and posts the cost (`manure-storage.ts:640-690`); nothing previews or receipts it.
- **Apply has no gates.** The dialog is the raw tool form; `NOT_READY` and `UNSUPPORTED` are not in the copy table (`language.ts:3-30`) and fall through to a generic sentence.
- **No stop path.** The prompt's `Stop windrow` cannot be offered because the engine has no action for it; mass disposition is defined nowhere.
- **No cure-complete inbox card.** The engine alert exists (`manure-storage.ts:1212-1220`) but is not a typed, actionable inbox entry.
- **The compost glossary entry is the only teaching** (`glossary.ts:415-420`); no tutorial step mentions compost (`tutorial.ts:70-107`).

## Proposed UX

- **Compost yard tab** in the Manure hub: a grid of up to twelve windrow cards, grouped by stage when more than six exist. Each card: stage chip in words, progress ring plus `"Turn 2 of 3 - 18/60 days curing"`, estimated finished kg marked `estimate` until Ready, and the next step in plain words.
- **Windrow detail:** a small timeline - built day, each turn with its date, cure start, cure end, finished estimate - plus `Turn`, `Apply` and `Stop` (once the engine has it).
- **Turn button** enabled only when due, with the reason when not ("Next turn allowed in 3 days - cure paused").
- **Apply dialog:** field picker, setback checklist, winter status, rate cap, nutrient preview marked estimate, and cost. Confirm disabled with a reason until gates pass.
- **Cure-complete inbox card:** "Windrow 4 finished curing - ready to apply." with `Apply` and `View windrow`.
- **Empty state:** "No windrows yet. Build one from stored manure to start composting." with `Build windrow`.
- Primary flow: notice raw manure piling up → `Build windrow` with feedstock kg and the expected finished mass → card appears as `Building` → turn when the card says due → cure counter runs → Ready → apply to a field with passing gates → the windrow empties and the field card rises.

## Data and server needs

- A `ManureDeskView.windrows[]` projection: `id`, `facilityId`, `stage`, `turnCount`, `turnsRequired`, `nextTurnDay`, `cureDaysElapsed`, `cureDaysRequired`, `finishedKgEstimate`, `cured`, `feedstockKg`, `labourHours`, `temperatureC`, `enablingTool`.
- Yard capacity (`12`) and a `yardFull` flag so Build can be disabled with the reason.
- A turn-due and cured alert with the windrow id and enabling tool (`manureAlerts` already produces both at `manure-storage.ts:1212-1235`).
- A `stop` action with an explicit mass disposition (returned to storage or lost with a note), or the UI omits Stop and the prompt's criterion stays open.
- A cap on `turnCount` at `COMPOST_TURNS_REQUIRED` so the UI's `0/3` is true.
- Cure labour and cost previewed from the same constants the Night sweep charges (`manure-storage.ts:102-109`).
- Application nutrient credit and efficacy factor in the apply result so the receipt is itemized.

## Accessibility

- Progress rings are paired with text (`"Turn 2 of 3 - 18 days curing"`), never a ring alone.
- Stage chips are words, not colours; each card's accessible name includes its stage.
- The yard is a keyboard-navigable grid with focus order by stage then id, and each card is a single focus stop.
- kg and days use tabular figures with units.
- Reduced motion stops the steam animation; the chip and counters update statically.

## Player mental model and learnability

- **Prerequisites:** the student has hauled manure once and knows compost is a slow, processed form of it.
- **Likely misconception:** turning is optional maintenance. The card shows three required turns and a paused cure clock, so the sequence is visibly the process.
- **First success:** build one windrow, turn it once, and see the stage chip move from Building to Turning 1.
- **Teaching order:** build, turn three times, cure sixty days, apply, then juggling several windrows.
- **Safe practice:** a stopped windrow explains what happens to the mass, and the yard accepts only up to twelve.

## Usability risks

- **Letting the cure clock stall unnoticed** - prevention: the card reads "needs a turn - cure paused" and sits in the plan queue; recovery: `Turn now` resumes the clock.
- **Overbuilding the yard** - prevention: the yard shows `12 of 12` slots before Build is enabled; recovery: `Apply or stop one` frees a slot.
- **Applying compost without checking the gates** - prevention: the apply dialog shows setbacks, winter status and rate cap like any manure spread; recovery: choose another field with the windrow kept.
- **Trusting the finished-mass estimate as final** - prevention: the estimate is labelled until Ready; recovery: the apply result posts the actual credited nutrients.

## Emotional experience and pacing

- **Before:** curiosity about turning waste into something the field wants.
- **During:** a patient craft rhythm - turn, wait, turn, watch the cure counter.
- **After:** satisfaction when a Ready windrow empties into a field and the journal records the credit.
- **Peak and ending:** applying the first finished compost is the peak; the full yard of Ready windrows is the ending.

## Juice and feedback moments

- **Turn** (level 1): the progress ring advances and the days-curing text refreshes; reduced motion: static text update; sound: pitchfork scrape, opt-in.
- **Cure complete** (level 2): the stage chip changes to Ready and the inbox card arrives; reduced motion: instant chip change; sound: soft chime, opt-in.
- **Apply finished compost** (level 2): the windrow empties and the field nutrient card fills; reduced motion: both update at once; sound: none.

## Open questions

- Twelve windrows: is that a comprehensible yard at a glance, or does it need grouping by stage?
- Does a turn reminder need to be automatic, or is the plan-queue pin enough?
- How should the game explain that compost is worth more per field than raw spreading without hiding the time cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, turn, cure and apply a windrow without reading JSON or a tool name.
- [ ] The three turns and the cure days are visible and must complete before applying.
- [ ] The finished mass and nutrient credit are previewed and then posted.
- [ ] The yard is bounded and a full yard says so.
- [ ] Application obeys the same setbacks and winter gate as raw manure.
- [ ] A stopped or interrupted windrow is explained without losing the player's place.

## Core dependencies (out of scope)

- Turns required, cure days, finished share and the windrow cap are engine constants.
- Whether turn and cure labour is charged and capacity-gated is engine behaviour; the UI shows the labour it is told about and never promises a charge that is not enforced.
- Nutrient effect on soil and setback rules are engine; the UI displays them.
- A stop-windrow action and its mass disposition do not exist yet; they must be specified in the engine before the UI can offer them.
