# Cold-wet-newborn farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/24-cold-wet-newborn-farmer.md`. Focus: the Guided Farm experience of a cold, wet night in the barn - bedding, brooders, creep zones, and the newborns that depend on them.

## Player fantasy

The forecast turns wet and cold, and you are the one who walks the barn at midnight. You feel the damp straw, check the brooder lamp over the newest cohort, make sure the creep zone is dry and reachable, and read the newborns' condition before losses happen. You want the Young stock card to be that walk in your pocket - each cohort's exposure, each protection in place, and the honest difference between what you provided and what the engine actually counted.

## Goals

- **See exposure:** cold and wet forecast beside each newborn cohort's shelter, bedding and protection.
- **Assess honestly:** the cold-wet assessment, risk flags and protection coverage, with unavailable assessments stated rather than guessed.
- **Keep bedding dry:** bedding status is consistent across every card, and a bedding task visibly changes the risk state.
- **Place protection:** brooder coverage and creep-zone access with their real effect on losses, or an honest "no effect recorded" when the engine does not apply them.
- **Settle mortality:** neonatal losses are attributed to exposure and to the protection that was or was not in place.
- **Learn the trade:** the recap shows which nights cost the most and what protection would have changed.

## Where it appears

- **Guided Farm:** the Barn desk with a Young stock tab - a cohort list, a Night pass card, a Bedding card, a Brooder card, a Creep zone card, and a Mortality ledger; the Weather strip's cold-wet chip; and the season recap's newborn panel.
- **Manual:** livestock-status and husbandry forms, with cohort pickers, bedding state, brooder and creep settings.
- **AI cockpit:** the husbandry and assessment calls the model made, the risk and mortality deltas returned, and any rejected call with its code.

## Core loop

1. **Notice** the cold-wet chip and the cohort list: which newborns are exposed, which are protected.
2. **Choose** bedding upkeep, brooder placement or creep-zone access for the most exposed cohort.
3. **Confirm** the task with the cost, the cohort and the expected risk change in view.
4. **See** the Night pass resolve: risk flags, protection coverage, and any losses with their attribution.
5. **Plan** the next cold night from the ledger and the forecast.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read exposure | Young stock tab | Cohort | Cold-wet conditions, shelter, bedding, protection |
| Refresh bedding | Bedding card | Cohort, task | Work order; bedding state changes when it completes |
| Place a brooder | Brooder card | Cohort, brooder, position | Coverage changes; effect on losses shown |
| Set creep access | Creep card | Cohort, zone | Access state; feed and shelter effect or an unavailable note |
| Read the night pass | Night pass card | Night | Risk flags, protection, losses and health changes |
| Review the ledger | Season recap | - | Losses by night, protection in place, condition trend |

- Task dialog controls: the cohort is preselected from the Young stock row and shown by age and head count (`Cohort 3 · 9 days · 24 head`), the brooder is a picker of available brooders with their condition, and the creep zone is a picker of zones the cohort can actually reach; bedding quantity is a bounded stepper with its unit.

## Screens and panels

- **Cohort list:** one row per newborn cohort - age in days, head count, body condition, bedding state, brooder coverage, creep access - with an exposure badge on the most at-risk row.
- **Night pass card:** the night's low temperature, rain, wind, and a plain sentence per cohort - "Dry bedding, brooder covered, no loss" or "Wet bedding, no brooder, 2 lost".
- **Bedding card:** a single dry, damp or wet state per cohort with the day it changed; the same state is used everywhere, and a contradiction between cards is a bug the prompt asks to prevent.
- **Brooder card:** coverage as a percentage of the cohort, the brooder's condition, and the assessed protection in words.
- **Creep zone card:** access state and what the engine records; when tracked cohorts get no recorded benefit, the card says "no effect recorded for this cohort" instead of promising shelter.
- **Mortality ledger:** night, cohort, losses, cause line, and protection in place.
- **Empty state:** "No newborn cohorts yet. Losses will appear after the first cold-wet night." with a link to the barn.

## Feedback and consequences

- **Before commitment:** the task preview names the cohort, the cost, the current bedding or coverage, and the expected risk change - labelled an estimate.
- **After commitment:** a journal line such as "Cold-wet night: 4 C, 18 mm rain. Cohort 3 wet bedding - 2 lost. Brooder covered cohort 4 - no loss." and the cohort row updating.
- **Warnings:** a cold-wet night forecast with an unprotected cohort, wet bedding older than a day, and a cohort whose condition is falling - each with the cohort and the number.
- **Never hide:** the losses, the protection actually counted, or the fact that a protection had no recorded effect.

- **In-dialog receipt:** a bedding, brooder or creep task ends on a receipt inside the dialog - the cohort, the task, protection before -> after and the cost - with "Do another cohort" and "Done"; the Night pass stays the separate settled record.

## Progression and unlocks

- **New player:** one cohort, the bedding card and a single night pass.
- **Mid game:** brooders and creep zones unlock after the first cold-wet night with a loss.
- **Later:** multiple cohorts and the recap's protection comparison appear once the herd has two newborn groups.

## Failure and recovery

- "Bedding is already dry for this cohort." -> the card shows the last change day and refuses with the reason.
- "No brooder is available." -> the card offers a purchase or hire path, or says none is in stock.
- "Creep-zone effect is unavailable for this cohort." -> the card says so and keeps the access state visible.
- "The husbandry window for this task has closed tonight." -> the card names the next window.

## Workers and automation

- Bedding, brooder and creep tasks are work orders: the crew panel shows the worker, the cohort and the phase, and the Night pass lists what was done before it resolves.
- The queue flags a cohort whose bedding change is due on a cold night, with the forecast in the reason.

## Accessibility and comfort

- Keyboard path: Barn desk -> Young stock tab -> cohort -> bedding or brooder card -> confirm.
- Bedding state and exposure use words and icons as well as colour; losses are always written as numbers.
- Temperatures use C, rain uses mm, coverage uses percent, and losses use head counts.
- Reduced motion: the Night pass resolves as a static card; no animal distress animation.
- Plain copy: "cohort" is explained as "a group of newborns of the same age", and "creep zone" as "a small sheltered area the young can reach but adults cannot".

- The Young stock tab, cohort rows and task dialogs fit 360 px in one column with no horizontal overflow, and each cohort row's action buttons are 44 px targets.
- Axe serious/critical clean with the bedding dialog open; the exposure badge's accessible name includes its word and the reason, and the bedding state is text plus icon, never colour alone.

## Player mental model and learnability

- **Prerequisites:** the student knows newborns are fragile, that wet and cold are dangerous, and that shelters help.
- **Likely misconception:** that any shelter counts. The Night pass shows protection as assessed coverage, and the creep card reports when a zone has no recorded effect, so the player learns the difference between built and effective.
- **First success:** getting a cohort through a cold-wet night with dry bedding and full brooder coverage and no loss.
- **Teaching order:** exposure -> bedding -> brooder -> creep zone -> night pass -> mortality ledger -> recap.
- **Safe practice:** Practice mode; a task can be previewed, and the first cold night is mild.

## Usability risks

- **Bedding status contradicts itself between cards** - prevention: one bedding state is shown everywhere and the card names its source; recovery: the journal keeps the last change.
- **A protection is assumed to work** - prevention: the card shows assessed coverage and says "no effect recorded" when the engine reports none; recovery: the ledger compares protected and unprotected nights.
- **Losses are read as bad luck** - prevention: each loss row names exposure and protection; recovery: the recap groups losses by cause.
- **Trust risk:** coverage and risk percentages can look exact - prevention: they are labelled assessments with their inputs; unavailable assessments are stated.

- **A bedding task disabled with no visible reason** - prevention: a cohort whose bedding is already dry stays listed with the last change day and the reason; recovery: the card offers the next due cohort.
- **A missing brooder-coverage assessment read as full protection** - prevention: "not assessed" renders distinctly from 100% and the row says why; recovery: the Night pass reports what protection was actually counted.

## Emotional experience and pacing

- **Before:** a quiet worry as the forecast turns.
- **During:** care and urgency while checking cohorts and placing protection.
- **After:** relief when the night passes clean, or a heavy but fair accounting when it does not.
- **Peak and ending:** the peak is the Night pass resolving; the ending is the ledger's attribution. Remove the feeling of helplessness: every loss has a named cause and a next action.

## Juice and feedback moments

- **Cold-wet chip appears** (level 1): the weather strip shows the chip with the night's low and rain; reduced motion: static chip; sound: none.
- **Night pass resolves** (level 2): the cohort rows settle their risk flags and the loss count appears with a short hush; reduced motion: final rows; sound: a low barn ambience, opt-in.
- **Cohort survives protected** (level 3): the row's exposure badge clears and the brooder coverage stamp lands; reduced motion: final stamps; sound: a soft contented animal sound, opt-in.

## Open questions

- Is a per-cohort card or a per-night list the better primary view for a student?
- Should the creep-zone card ever be hidden until the engine can record its effect?
- How much animal distress should the copy imply without being upsetting for students?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each cohort shows exposure, bedding state, brooder coverage and creep access before a task.
- [ ] Bedding status is consistent across every card and changes only through a recorded task.
- [ ] A cold-wet night resolves with risk flags, protection counted, and losses attributed.
- [ ] A creep zone with no recorded effect for a cohort says so instead of promising shelter.
- [ ] The mortality ledger and recap explain each loss by exposure and protection.
- [ ] Any assessment the engine does not publish shows an honest unavailable state.

- [ ] A bedding, brooder or creep task ends in an in-dialog receipt with the cohort, the task, protection before -> after and the cost, separate from the Night pass.
- [ ] Task dialogs preselect the cohort, list only brooders and reachable creep zones, and use a bounded unit-labelled bedding stepper.
- [ ] A cohort whose bedding is already dry is a disabled row with its last change day and reason.
- [ ] A missing coverage assessment reads "not assessed", distinct from 100%.
- [ ] The Young stock tab at 360 px has no horizontal overflow, the bedding dialog is axe serious/critical clean, and bedding state is text plus icon.
- [ ] A test names the behaviour: the bedding state is identical on every card and changes only through a recorded task.

## Core dependencies (out of scope)

- The cold-wet newborn, brooder and creep-zone assessments, herd discipline, body condition and the nightly livestock tick are engine systems; the UI displays their output.
- Mortality, health and welfare settlement remain engine authority.
- The bedding-dry window and creep-zone effectiveness for tracked cohorts are engine wiring concerns; the UI reports their state honestly.
