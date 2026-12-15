# Perturbation-roundtrip farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md`. Focus: the Guided Farm and cockpit experience of playing with renamed tools and labels, seeing each renamed call translated back to the real action, and being certain the farm ends up in exactly the same state.

## Player fantasy

You are the farmer who likes the labels peeled off the jars now and then - can you still tell the actions apart when they are called something else? You want to try a renamed view for fun or for practice, watch the game translate "check the paddock" back into the real tool, and then open the ledger and see the same fields, the same orders and the same cash as before.

## Goals

- **Try renamed labels safely:** a perturbation profile renames the prompt view only.
- **See the translation:** each renamed call shows the canonical tool and arguments it became.
- **Keep state identical:** the same seed and the same calls produce the same canonical state under every profile.
- **Catch a silent mismatch:** if a renamed run settles differently, the game compares and shows the difference.
- **Never leak the alias:** a renamed tool name never appears in farm state, work orders or alerts.
- **Learn the actions, not the names:** the player should understand what a tool does regardless of its label.

## Where it appears

- **Guided Farm:** the Practice Lab's "renamed labels" toggle, the translation log drawer and the state comparison card.
- **Manual:** the run form's perturbation profile select - brief.
- **AI cockpit:** the run detail with the renamed tool list, the translated calls and the canonical hash comparison - brief.

## Core loop

1. **Notice** the Practice Lab toggle: "Use renamed labels for this run".
2. **Read** the short explanation: labels change, actions do not.
3. **Play** a day with renamed tools and watch the translation log fill.
4. **Open** a translated call and see "renamed -> canonical" with the arguments.
5. **Finish** the day and open the state comparison: fields, orders and cash.
6. **Confirm** the states match, or read the mismatch report if they do not.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Toggle renamed labels | Practice Lab | On/off | Starts the next day with a renamed view |
| Open the translation log | Run drawer | Call | Shows the renamed name and the canonical action |
| Compare state | Comparison card | Two runs | Diffs fields, work orders and cash |
| Open a field status | Comparison card | Field | Shows the canonical field record |
| Rerun the day | Practice Lab | Seed | Repeats the same day under another profile |
| Report a mismatch | Mismatch banner | Call id | Files the translation defect |

- **Control specificity:** the profile select lists each profile with a plain description and a sample rename; the day rerun keeps a seed field with a "same seed" lock; the comparison filters by fields, work orders or cash.
- **Bounds, units, defaults:** the seed is an integer field with a dice button defaulting to the current run's seed, cash carries a currency unit and row counts are whole numbers, and the toggle defaults to off and is enabled only in Practice.
- **Picker over id:** a translated call is opened from its log row (alias -> canonical) rather than by call id, and the mismatch field is picked from the comparison's differing rows, never typed.

## Screens and panels

- **Practice Lab toggle:** a switch with a sentence and a small example ("'inspect paddock' means 'get_field_status'").
- **Translation log:** one row per call: the renamed label, an arrow, the canonical tool, and the argument fields restored.
- **State comparison card:** three columns - baseline, renamed, verdict - for fields, work orders and cash, with a row-level "same" or "differs".
- **Field status viewer:** the canonical record for a field, with a note that aliases are not stored in state.
- **Mismatch banner:** "This call was translated differently from the baseline" with the call id and a report button.
- **Empty state:** "No renamed runs yet. Turn on renamed labels and play a day to build a comparison."

## Feedback and consequences

- **Before commitment:** the toggle explains exactly what will be renamed and what will not.
- **After commitment:** each translated call appears in the log with its canonical result.
- **At comparison:** a single verdict row, "same state", or the specific differing rows.
- **Warnings:** "This profile renames labels only; prices, rules and results are unchanged."
- **Never hide:** the canonical name behind an alias, any argument that was rewritten, or a state difference.
- **In-dialog receipt:** the comparison card keeps a receipt - seed, profile pair, rows compared, verdict "same state" or the differing rows - with a "Rerun under another profile" action; a mismatch report returns a receipt id.
- **The deal is visible before commitment:** the toggle and profile preview state exactly what will be renamed and what will not before the day starts, and the baseline / renamed / verdict columns are labelled before any verdict is read.

## Progression and unlocks

- **New player:** the Practice Lab is closed; the default labels are used everywhere.
- **Early:** the renamed toggle unlocks in practice only.
- **Mid:** the translation log and comparison card become available.
- **Later:** the player can replay the same day under each profile and compare the whole set.

## Failure and recovery

- "That label does not map to any action." -> the log shows the unmatched label and the available canonical list.
- "This call changed a different field than the baseline." -> the comparison highlights the field and the amount.
- "The renamed run ended with different cash." -> the mismatch banner links both run reports.
- "The profile is not available for this run type." -> the select greys it and names where it is supported.
- Every failed translation keeps the run and its log for inspection.

## Workers and automation

- Crew actions are translated the same way as the player's; no worker sees an alias as a real instruction.
- An automation's call is logged with its canonical name, so a reviewer can audit it.
- The plan queue stores canonical actions only; a renamed label never becomes a saved job.

## Accessibility and comfort

- The translation log is a table with the alias, the canonical name and the arguments as separate columns.
- "Same" and "differs" use words plus icons, never colour alone.
- The comparison card is readable row by row by a screen reader, with a caption naming the seed.
- Reduced motion: the arrow between names does not animate; the row appears.
- The toggle is a labelled switch with its state in text.
- "Perturbation" is explained once as "renaming the labels without changing the actions".
- Keyboard path: Practice Lab -> toggle -> play day -> translation log -> comparison -> field status, with Escape closing the log back to the run drawer.
- At 360 px the comparison card stacks baseline / renamed / verdict per row with no horizontal overflow; the toggle, Rerun and Report controls are 44 px targets; axe reports no serious or critical violations with the comparison open.

## Player mental model and learnability

- **Prerequisites:** the student knows a name is not the same as a behaviour.
- **Likely misconception:** "A renamed tool is a different tool." The log shows the same canonical action and the comparison shows the same state.
- **First success:** making one renamed call and seeing it translated back to a familiar action.
- **Teaching order:** what is renamed -> what is not -> how a call is translated -> how state is compared -> what a mismatch means.
- **Safe practice:** Practice mode only; the toggle is never available in a scored season.

## Usability risks

- **The player believes the renamed run is a different game** - prevention: the toggle's explanation and the same-state comparison; recovery: the comparison opens row by row.
- **An alias is mistaken for a new unlock** - prevention: every alias is paired with its canonical name in the log; recovery: the tool drawer lists canonical actions only.
- **A real mismatch is dismissed as cosmetic** - prevention: the mismatch banner names the call and the state field; recovery: one report files it with both runs.
- **Trust risk: the comparison says "same" without evidence** - prevention: the verdict expands to the compared rows; recovery: each row links to the canonical record.
- **A missing row is read as a match** - prevention: a field absent from one side shows "missing in renamed run", never blank or skipped; recovery: the mismatch banner names the row and files it.
- **The renamed toggle is disabled with no reason** - prevention: outside Practice the toggle stays visible with "Practice only" and a link to the Practice Lab; recovery: the profile select names where it is supported.

## Emotional experience and pacing

- **Before:** playful curiosity, like reading a menu in another language.
- **During:** the little puzzle of matching an alias to a familiar action.
- **After:** confidence when the ledger matches; a sharp, useful suspicion when it does not.
- **Peak and ending:** the peak is the moment a renamed call resolves to the action you meant; the ending is a comparison card that closes the loop. Remove the fear that a label change quietly changed the farm.

## Juice and feedback moments

- **Alias translated** (level 1): the arrow in the log resolves from the alias to the canonical name; reduced motion: both names appear; sound: none.
- **State comparison matches** (level 2): the verdict row stamps "same state"; reduced motion: static stamp; sound: one soft click, opt-in.
- **Mismatch found** (level 2): the banner marks the differing row; reduced motion: static mark; sound: none.

## Open questions

- Is renamed-label play fun for students, or purely a benchmark integrity tool?
- How much of the translation log should a player see before it becomes technical noise?
- Should the comparison show hashes, or only human-readable rows?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every renamed call is logged with its canonical tool and restored arguments.
- [ ] The same seed and calls produce the same fields, orders and cash under every profile.
- [ ] A renamed label never appears in farm state, work orders or alerts.
- [ ] Any state difference between profiles is surfaced with the call and the field.
- [ ] No call id, alias or raw JSON appears as the primary label; each log row shows alias -> canonical farmer name with arguments in named fields.
- [ ] The seed is bounded and defaulted to the current run, and the profile picker describes each profile in words.
- [ ] The comparison verdict names the seed, the profiles and the row counts, and expands to row-level same/differs.
- [ ] A differing or missing row is surfaced with its field and amount, never averaged into "same".
- [ ] At 360 px the comparison has no horizontal overflow, targets are 44 px, and axe is clean with it open.

## Core dependencies (out of scope)

- The rename map, call translation and canonical state are engine-owned; the UI displays the translation and never performs its own rename.
- State comparison is a read of canonical records; the UI diffs them but does not reconcile or repair them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
