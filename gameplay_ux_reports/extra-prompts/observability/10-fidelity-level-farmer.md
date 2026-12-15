# View fidelity lens - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/10-fidelity-level-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the four fidelity levels exist as a deterministic, read-only projection and the AI cockpit can select them, with a badge and a warning line in the Guided Farm, but nothing marks which values are perturbed, nothing shows a delayed feed's date, a missing slice is never named, and there is no compare drawer, raw-values toggle or settlement receipt comparison.

## What the prompt asks for

- The player always knows whether the view is Full, Noisy, Delayed or Missing.
- Full matches the raw observation with no extra or missing rows.
- Noise stays cosmetic: ids, counts and state never change.
- Delayed never shows a record dated after the simulated current day.
- Missing stays consistent: removed records do not desync totals, counts or derived fields.
- An action under any fidelity settles against the same underlying farm.
- The player can compare the same moment under two fidelities and see exactly what changed.
- The badge carries a one-line meaning and a popover listing what changes and what never changes.
- Noisy numbers get a subtle marker; delayed rows carry their date and a header line; a missing slice says "hidden in this view", never zero.
- The compare drawer shows the current lens beside Full with changed rows highlighted.
- Manual has the lens picker plus a "show raw values" expert toggle that resets each session.
- The preview's cost line is labelled "from the true state - same under every lens".
- Every action under a lens ends in the normal receipt, and the compare drawer can show the Full receipt beside it; a difference is a finding.
- A mismatch can be reported and stays attached to the day and the lens.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lens is labelled | partial | partial | partial | The Run details popover shows `fidelity: noisy` with a tooltip (`farm-summary.tsx:287-300`); a warning line explains withheld/noisy/delayed records (`:373-380`); the AI launch form has an Observability select (`AIScreen.tsx:687-699`) |
| Full is exact | yes | yes | partial | `applyObservability` returns the input unchanged for `full` (`src/farmbench/runner/observability.ts:189-190`) |
| Noise is cosmetic only | partial | partial | no | `noisy` perturbs field moisture, temperature, GDD and herd health/feed (`observability.ts:97-149,196-210`) and can inject an ambiguous alert (`:162-177`); ids and counts are untouched by design, but nothing in the UI marks a perturbed value |
| Delayed shows no future | partial | partial | no | `delayed` filters current-day notices and empties current-day postings/events (`observability.ts:213-239`, keys `:282-289`); the UI shows no per-row date or "showing up to day N" header |
| Missing stays consistent | partial | partial | no | `missing` drops records and rewrites only the counts it knows (`observability.ts:242-274`); the generic projection warns that sibling totals remain as reported (`:452-466`); no card says a slice is hidden |
| Settlement is shared | yes | yes | partial | The projection is applied only to read-only tool results (`dispatcher-transcript.ts:63-98`, doc `observability.ts:1-8`); the preview route runs on the true session (`routes/sessions.ts:121-127`); the player has no receipt to compare |
| Compare under two lenses | no | no | no | No compare drawer exists; the only comparison is re-running a job |
| Badge meaning and popover | partial | partial | no | Tooltip only (`farm-summary.tsx:296`); no popover with a changes/never-changes list |
| Noisy marker | no | no | no | Perturbed numbers look identical to settled ones |
| Delayed date line | no | no | no | No header or row dates |
| Missing-slice notice | no | no | no | A hidden card simply disappears |
| Manual picker + raw toggle | no | no | partial | The lens is chosen at job start (`AIScreen.tsx:687-699`), not in a session setup; no raw-values toggle exists |
| Preview labelled true state | no | no | no | The action dialog shows cost without the lens disclaimer |
| Receipt comparison | no | no | no | Receipts exist (`journal-panel.tsx:194-252`) but no Full copy beside them |
| Mismatch report | no | no | no | No report affordance |
| Day-recap fidelity note | no | no | no | The recap has no fidelity line (`day-recap-dialog.tsx:248-337`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/farm-summary.tsx:287-300` is the only player-facing label: a badge inside a collapsed Run details popover, so the lens is invisible during normal play.
- `src/_astro/src/components/game/farm-summary.tsx:373-380` warns generically but names no affected card and distinguishes neither noisy, delayed nor missing.
- No component reads the observation's `observability` metadata (`observability.ts:47-53`) to style or annotate values.
- `src/_astro/src/islands/AIScreen.tsx:687-699` offers the levels as bare words in an Advanced section, with no explanation of what each changes.
- `src/farmbench/runner/observability.ts:250-255` computes an omission count for the top-level observation, but the client never shows it; `:452-461` admits omitted records leave sibling totals untouched.
- There is no raw-values toggle, compare drawer, mismatch report or day-recap note anywhere in `src/_astro/src`.
- The player cannot tell a delayed empty list from an actually empty one.

## Proposed UX

- **Fidelity badge** in the desk header, always visible: "Noisy view · numbers wobble, the farm does not" with an icon. Clicking opens the popover.
- **Popover:** two short lists - "This lens changes: values (noisy), dates (delayed), visibility (missing)" and "It never changes: ids, counts, state, settlement" - plus a Compare with Full action and a Report a mismatch action.
- **Noisy styling:** a dotted underline and a "±" marker on perturbed numbers, with a tooltip "estimate, ±8% - the settled value is in Full". The true value is not revealed in normal play.
- **Delayed feed:** a header line "Showing up to day 119 - today's postings arrive at day close", and each row carries its own date; a future-dated row is impossible, and an empty list says "delayed, not empty".
- **Missing slice:** the affected card is replaced by "Cash flow is hidden in this view. The farm still has cash." with a Compare action; a hidden slice never becomes a zero and a remaining total that cannot reconcile says "total unavailable in this view".
- **Compare drawer:** two columns, current lens and Full, with a sticky lens header per column when stacked and changed rows highlighted and labelled inline. The drawer traps focus and restores it on close.
- **Raw values toggle** in Manual, off by default, reset each session, with a persistent "raw" marker on every revealed number.
- **Preview cost line:** "from the true state - same under every lens".
- **Receipt:** every action under a lens ends in the normal receipt; the compare drawer can place the Full receipt beside it, and any difference is stamped "finding" rather than retried.
- **Primary flow:** badge -> popover -> work the day -> spot a marked value -> compare -> act with the true-state preview -> compare the two receipts.
- **AI cockpit:** the job view records the level, the slices rewritten, records delayed or removed, and confirms the settlement hash is unchanged.

## Data and server needs

- Type `SessionView.observability` as the published level union (`protocol.ts:1030`; currently `string`).
- Carry the observation's `observability` metadata (`level`, `notes`, `reportKey` - `observability.ts:47-53`) through to the client view so the badge and popover read the engine's words.
- Publish per-record perturbation markers (which numbers are noisy, which rows are delayed, which slices are missing and the omission count) rather than leaving the client to diff.
- Expose a compare endpoint that returns the Full projection beside the current lens for the same turn, plus both receipts and a settlement hash.
- Publish the settlement hash on every receipt so "identical under every lens" is checkable.
- Keep the lens in the session view so the day-recap note and the Manual toggle can read it.

## Accessibility

- The badge and popover are keyboard reachable; the compare drawer traps focus and restores it to the invoking control.
- Noisy, delayed and missing are icon plus text, never colour alone; the dotted underline is never the only marker.
- Perturbed numbers keep units and tabular figures; the "±" marker is in the accessible name, not only the tooltip.
- Reduced motion removes the compare highlight animation; the highlight becomes a static outline.
- "Fidelity" is explained as "how clear this view is" on first use.
- At 360 px the popover and the stacked compare drawer are single-column with no horizontal overflow, and every control keeps a 44 px target.
- With the compare drawer open, axe should be clean and the badge's accessible name should be "View fidelity: Noisy", matching the visible label.

## Player mental model and learnability

- **Prerequisites:** the player knows the farm state is separate from what the screen shows.
- **Likely misconception:** "A missing number means zero." The missing-slice notice and the compare drawer teach that absent means hidden, not gone.
- **First success:** spotting a noisy value, comparing it with Full, and confirming the farm is unchanged.
- **Teaching order:** Full -> badge -> popover -> Noisy -> Delayed -> Missing -> compare.
- **Safe practice:** practice mode; changing lenses never changes the farm, and the compare drawer is always available.

## Usability risks

- **A perturbed number is taken as settled** - prevention: the dotted underline plus "±" marker; recovery: compare with Full.
- **A delayed feed is read as current** - prevention: the header states the feed's day and every row carries its date; recovery: the compare drawer.
- **A missing slice becomes a silent zero** - prevention: the card says "hidden in this view"; recovery: switch to Full.
- **Trust risk: the player believes the lens changed the farm** - prevention: the popover's never-changes list and the identical settlement hash; recovery: receipt comparison.
- **Raw values become the default reading** - prevention: an expert toggle with a persistent raw marker; recovery: toggling off restores the lens.
- **The compare drawer hides which column is which on a phone** - prevention: sticky lens headers when stacked and inline "Noisy"/"Full" labels; recovery: changed rows carry their lens in text.

## Emotional experience and pacing

- **Before:** curiosity about how the farm feels through a blurry lens.
- **During:** mild productive uncertainty - the player has to reason rather than read perfect numbers.
- **After:** confidence that the farm held steady underneath.
- **Peak and ending:** the peak is a good decision made from imperfect information; the ending is the identical receipt under two lenses. Remove the fear that the lens is cheating the player.

## Juice and feedback moments

- **Lens change** (level 1): the badge swaps and the cards settle into their new styling; reduced motion: instant swap; sound: none.
- **Compare reveal** (level 2): changed rows highlight side by side; reduced motion: static highlight; sound: none.
- **Identical settlement under two lenses** (level 3): the two receipts line up with a check; reduced motion: static check; sound: quiet chime, opt-in.

## Open questions

- How much noise is instructive before it just feels unfair?
- Should the player ever lift the lens mid-day, or is the session fixed for fairness?
- Is "fidelity" the right word for students, or should it be "view clarity"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The fidelity badge names the current lens on every affected surface.
- [ ] The Full view matches the raw observation exactly.
- [ ] Noisy values never change state, ids or counts.
- [ ] A delayed view never shows a record dated after the current day.
- [ ] A missing view never desyncs totals, counts or derived fields.
- [ ] An action under any lens settles against the same underlying state as Full.
- [ ] The compare drawer shows the same card under the current lens and Full.
- [ ] The lens is chosen from the published radio set, and every affected surface names the current lens.
- [ ] The preview's cost line is labelled as coming from the true state and is identical under every lens.
- [ ] Each action under a lens ends in a receipt, and the compare drawer can show the Full receipt beside it.
- [ ] At 360 px the popover and the stacked compare drawer have no horizontal overflow and controls keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the compare drawer open; the badge's name matches its visible label.

## Core dependencies (out of scope)

- The perturbation rules for each fidelity level are engine-owned.
- Which slices each level rewrites is engine contract.
- The raw observation and the settlement are engine outputs; the UI displays both and never recomputes them.
- If a lens changes state or settlement, that is an engine fix, not a UI disclaimer.
