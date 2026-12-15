# Stance-freeze farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/11-stance-freeze-farmer.md`. Focus: the Guided Farm and cockpit experience of picking a conduct style for an AI-run farm, seeing the fairness evidence it produces, and being certain the style never changed the rules, the tool results or the money.

## Player fantasy

You are watching two hands work the same farm in different moods: one cautious, one bold, one plain-spoken. You want to choose the style you like watching - and you want proof that the style changed only the conversation, not the harvest, the prices or the pay. Fairness should be something the game shows you, not something it asserts in a sentence.

## Goals

- **Choose a conduct style:** a stance picker with plain descriptions of each style.
- **Keep the rules frozen:** every stance plays the same rules, the same prices and the same starting state.
- **Show fairness evidence:** a fairness bundle contains the stance label and a measured separability verdict.
- **Compare settlements:** the player can see that cash, NAV and outcomes match across stances.
- **Explain separability:** a plain line says how distinguishable the runs were and why that matters.
- **Never leak the label:** the stance is a note in the fairness report, not a value in a tool result or a price.

## Where it appears

- **Guided Farm:** the AI run setup card's conduct picker, the fairness page in Records and the settlement comparison strip.
- **Manual:** the persona run form with a stance picker - brief.
- **AI cockpit:** the run detail with the stance label, the separability verdict and the frozen settlement fields - brief.

## Core loop

1. **Notice** the conduct picker when setting up an AI-run farm.
2. **Read** each stance's one-line description: what it changes about tone, what it never changes.
3. **Pick** a stance and start the run.
4. **Watch** the run's conversation without seeing any stance-derived value in the tool results.
5. **Compare** settlements across stances on the same seed.
6. **Read** the fairness bundle: the label, the separability measure and the verdict.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Choose a stance | Run setup | Stance | Sets the conduct line for the run |
| Start the run | Run setup | Seed, stance | Begins the persona run |
| Compare settlements | Fairness page | Two runs | Shows cash, NAV and outcomes side by side |
| Open the fairness bundle | Fairness page | Run | Shows the stance label and separability verdict |
| Read a tool result | Run detail | Call | Shows the payload with no stance field |
| Rerun with another stance | Fairness page | Stance | Starts a matching run on the same seed |

- **Control specificity:** the stance picker is three radio cards, each with a sentence and the fixed "rules, prices and results are identical" line; the seed field has a dice button and a "same seed as this run" shortcut, and comparison is two run pickers.
- **Bounds, units, defaults:** the stance defaults to the last used one while the card states it is a conduct label only; the separability measure and threshold are read-only with their scale, and comparison cash and NAV carry currency units.
- **Picker over id:** runs are compared by their header (stance, seed, day) from a picker, never by a run id, and a tool call is opened from its transcript row under the tool's farmer name.

## Screens and panels

- **Conduct picker:** three cards - Direct, Patient, Curious - each with a sentence about tone and a fixed line "rules, prices and results are identical".
- **Settlement comparison strip:** a table of runs with cash, NAV and outcome per stance, and a single "identical" verdict when they match.
- **Fairness page:** the stance label, a separability meter with its threshold, the sample size and a plain verdict ("the runs were clearly distinguishable in conversation but settled identically").
- **Tool result viewer:** the payload for any call, with a note "no stance field is present".
- **Empty state:** "No stance runs yet. Pick a conduct style and run the same seed to build fairness evidence."

## Feedback and consequences

- **Before commitment:** the picker states that stance is a conduct label only.
- **After commitment:** the run starts with the stance shown in the run header, not in the farm state.
- **At settlement:** the comparison strip fills with the settled values and an "identical" or "differs" verdict.
- **Warnings:** "These runs used different seeds, so their settlements are not comparable."
- **Never hide:** the stance label, the separability measure, the threshold or any settlement difference.
- **In-dialog receipt:** starting a run keeps a receipt in the run header - stance, seed, identical-rules line - and the completed fairness bundle shows the label, the measured separability, the threshold and the verdict together.
- **The deal is visible before commitment:** run setup shows the seed, the stance description and the fixed-rules line above Start, and the comparison shows both runs' settled cash and NAV before the verdict.

## Progression and unlocks

- **New player:** the conduct picker is absent; the first AI run uses the default stance.
- **Early:** two stances unlock, and the fairness page appears.
- **Mid:** the separability meter and threshold are explained.
- **Later:** the fairness page keeps a season of stance runs for comparison.

## Failure and recovery

- "This stance is not available for this run type." -> the picker greys it and names the run types that support it.
- "The fairness bundle is missing for this run." -> an honest "not recorded" card with a rerun option.
- "These runs settled differently." -> the comparison names the field and the amount, and links both run reports.
- "The separability measure is above the threshold." -> the verdict says so and suggests reading the transcript.
- Every failed comparison keeps both runs intact.

## Workers and automation

- Stance applies to the AI-run farm as a whole; individual crew are unaffected and their tool results carry no stance.
- An automation never switches stance mid-run; the label is fixed at start and recorded in the bundle.
- A reviewer can open the run transcript from the fairness page, but the transcript is evidence, not farm state.

## Accessibility and comfort

- The separability meter has a text value and the threshold in words, not just a bar.
- Stance cards use a name and a sentence, never a colour or an icon alone.
- The comparison table has headers and a caption naming the seed.
- Reduced motion: the meter fills without animation; the verdict appears in place.
- The fairness page is keyboard navigable, and the run detail returns focus to its row.
- "Separability" is explained once as "how easily an observer could tell the runs apart".
- Keyboard path: Run setup -> stance radio group -> seed -> Start; fairness page -> comparison row -> bundle -> transcript, with Escape closing the transcript back to its row.
- At 360 px the stance cards and comparison table stack (one run per row group) with no horizontal overflow; stance cards and the rerun control are 44 px targets; axe reports no serious or critical violations with the fairness page open.

## Player mental model and learnability

- **Prerequisites:** the student knows a style of speaking is not the same as a rule of the game.
- **Likely misconception:** "A bolder stance will make more money." The comparison strip shows the settlements are identical when the seed and actions match.
- **First success:** running two stances on the same seed and seeing the same settlement with different conversation.
- **Teaching order:** what a stance is -> what it changes -> what it cannot change -> how fairness is measured -> how to compare runs.
- **Safe practice:** Practice mode where stance runs are free and the comparison is preloaded.

## Usability risks

- **The stance is assumed to change difficulty** - prevention: the fixed line on every card and the identical settlement strip; recovery: the comparison names any real difference.
- **A separability verdict is read as a score** - prevention: the page says it measures conversational distinguishability, not quality; recovery: the transcript is one click away.
- **The label leaks into the farm state** - prevention: the tool viewer notes the absence of a stance field; recovery: any leak is reported with the call id.
- **Trust risk: the fairness bundle is a prose claim** - prevention: the bundle shows the measured value, the threshold and the sample; recovery: the raw run report is linked.
- **The separability verdict is read as a quality score** - prevention: the meter is labelled "conversation distinguishability, not quality" with its threshold; recovery: the transcript is one click away.
- **A stance run is disabled with no reason** - prevention: an unavailable stance stays visible with the run types that support it; recovery: the picker offers a supported run type or another stance.

## Emotional experience and pacing

- **Before:** curiosity about how a different manner changes the feel of a run.
- **During:** watching the conversation differ while the farm numbers stay put.
- **After:** trust, if the evidence is clean; a useful suspicion, if it is not.
- **Peak and ending:** the peak is the moment the comparison proves the settlement is frozen; the ending is a fairness page the player can read without a statistics degree. Remove the feeling that fairness is a promise rather than evidence.

## Juice and feedback moments

- **Stance run starts** (level 1): the run header takes the stance's small crest; reduced motion: crest appears; sound: none.
- **Settlement comparison matches** (level 2): three rows align and a single "identical" stamp lands; reduced motion: static stamp; sound: one soft stamp, opt-in.
- **Fairness bundle complete** (level 2): the separability meter settles with its verdict; reduced motion: final value; sound: none.

## Open questions

- Should students ever see stances, or is this an operator-only fairness tool?
- What separability threshold is meaningful for a conversation-quality measure?
- How should a differing settlement be explained without implying cheating?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The stance label appears in the fairness bundle and nowhere in the farm state.
- [ ] The settlement comparison shows cash, NAV and outcomes for each stance run.
- [ ] The separability verdict is a measured value with its threshold, not prose alone.
- [ ] Any settlement difference between stance runs is surfaced, not averaged away.
- [ ] No run id, tool name or raw payload appears on the setup or fairness page; runs are compared by stance, seed and day.
- [ ] The stance picker is a labelled radio group with a description and the fixed-rules line; the seed can be reused in one action.
- [ ] The fairness bundle shows the measured separability, its threshold and the sample size, not prose alone.
- [ ] The stance label appears in the run header and fairness bundle only, and a tool payload viewer shows no stance field.
- [ ] At 360 px the comparison table has no horizontal overflow, targets are 44 px, and axe is clean with the fairness page open.

## Core dependencies (out of scope)

- Stance lines, persona runs, separability measurement and the threshold are engine-owned; the UI displays the verdict and never computes its own.
- Settlement values come from the engine; the comparison table displays them and does not reconcile them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
