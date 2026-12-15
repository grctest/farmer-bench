# Nightly harness gate - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/11-nightly-harness-gate-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that the seeded nightly validity artifact is reviewed and can block a release on regression.

## Player fantasy

You are the night watch. While everyone sleeps, the seeded harness replays examples, metamorphic relations, exploits and driver samples. In the morning you check that its report was actually read - and that a regression would have stopped the release instead of being filed away and forgotten.

## Goals

- **See what it samples:** the master seed, the example count and the driver samples that actually ran.
- **Read the blocking report:** `blocked`, example failures, metamorphic failures, exploit violations, driver samples and the seed-set hash.
- **Probe a regression:** lower the samples or tamper with a driver; `blocked` must flip and the run must exit nonzero.
- **Keep the artifact:** a content-hashed nightly artifact exists and is reviewable.
- **Feed the gate:** baseline regression evidence reaches the V1-V9 decision.
- **Wire the release:** the release workflow runs the nightly gate - it does not merely check that a script exists.
- **See it block:** the nightly gate appears as a blocking entry in the release result; if it is absent, that is the finding.
- **Know if it is advisory:** a printed-but-unread report is labelled as such.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Nightly gate card, the run report's Validity section, and the release panel's nightly entry.
- **Manual:** the validity forms for running and inspecting the nightly gate - brief.
- **AI cockpit:** the job detail showing the master seed, sample counts and whether the release consumed the result - brief.

## Core loop

1. **Notice** the Nightly card: master seed, samples, blocked state and whether release consumes it.
2. **Open** a failure group and read its entries.
3. **Probe** a regression by lowering a sample count or tampering with a driver in a labelled test.
4. **Confirm** `blocked` flips and the run exits nonzero.
5. **Check** the artifact and the release wiring.
6. **Attempt** release and see whether the nightly entry is actually consulted.
7. **Restore** and file a finding if a blocked nightly never reached the release decision.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open nightly gate | Integrity > Nightly | - | Master seed, sample counts, blocked state, seed-set hash |
| Run the nightly gate | Nightly > Run | Master seed | A fresh report with failure groups |
| Inspect a failure group | Report | Examples, metamorphic, exploit, drivers | Entries with ids and reasons |
| Probe a regression | Nightly > Probe (labelled test) | Lowered samples or a tampered driver | Expected: blocked true and a nonzero exit |
| Inspect the artifact | Nightly > Artifact | - | Content hash, contents and consumers |
| Check release wiring | Nightly > Wiring | - | "Runs the gate" or "checks a script exists" |
| Attempt release | Release > Publish | - | Denied with the nightly entry, or released |
| Restore the probe | Probe banner > Restore | - | The real report returns |
| File a finding | Nightly > File finding | Group, artifact or wiring | A finding attached to the run |

- **Master seed:** a whole-number field with a reroll action, defaulted to the last used seed and labelled with the last run time; the sample counts are steppers with their minimums shown beside them.
- **Probe picker:** the regression probe preselects the failure group under inspection and offers "lower samples" or "tamper driver" as two labelled choices, never a raw driver id field.

## Screens and panels

- **Nightly card:** master seed, example count, driver samples, blocked state, seed-set hash and last run time.
- **Failure groups:** examples, metamorphic, exploit and driver samples - each with a count and its entries, and "none recorded" when the group ran empty.
- **Artifact panel:** the content hash, what it contains, and every consumer found - "none" is a visible finding, not a blank.
- **Wiring panel:** "Release runs the nightly gate" or "Release only checks that `validity:gates` exists", never a generic checkmark.
- **Regression probe card:** what was lowered or tampered, the expectation ("blocked flips and exit is nonzero"), and what a pass would mean ("a finding").
- **Release result list:** every gate entry, with the nightly entry present or explicitly absent.
- **Empty state:** "No nightly report yet. Run the gate with a master seed to produce one."

## Feedback and consequences

- **Before commitment:** the sample counts and blocking state are visible before a release attempt; the probe is marked as a test.
- **After commitment:** a denial names the nightly gate and its failure groups; a release shows the nightly entry in the result list.
- **Honest unavailable:** a run that did not execute shows "not run" for each group - never "0 failures".
- **Never hide:** `blocked` with a green badge, an artifact with no consumer, or a release that only checks for a script name.
- **Deal before commitment:** the release result list, including the nightly entry it will consult, is visible before Release is pressed; the player never learns after the fact whether the nightly gate was part of the decision.
- **Receipt:** after a nightly run or a release attempt the card keeps the seed-set hash, the failure-group counts and the `blocked` state that decided the outcome, until dismissed.

## Progression and unlocks

- **New player:** sees "nightly: passed / blocked" on their run.
- **Mid game:** the failure groups and artifact panel unlock after the first release attempt.
- **Later:** the regression probe and finding workflow unlock.
- **Expert:** nightly history across master seeds, with regressions marked.

## Failure and recovery

- "Nightly blocked: 3 example failures and 1 metamorphic failure." -> Open each group; the entries name what failed.
- "The nightly artifact has no consumer in release." -> That is a finding; the artifact panel says "none".
- "The release workflow only checks that a script named `validity:gates` exists." -> That is a finding; the wiring panel stays amber.
- "The regression probe did not flip `blocked`." -> That is a finding; the probe card keeps both states.
- Restoring the probe returns the real report; nothing about a release is edited.

## Workers and automation

The nightly gate is automation by nature. Its job view shows the master seed, the sample counts actually executed and whether the result reached the release decision, so a nightly run cannot be reviewed only as a log line.

## Accessibility and comfort

- Keyboard path through the failure groups and probe dialog; focus returns to the originating group.
- Passed, blocked, not-run and regression-probe states use icon + text, never color alone.
- Counts use tabular figures; seed-set and artifact hashes are copyable.
- Reduced motion: no pulsing on a blocked state; the state change is textual and immediate.
- "Nightly harness", "driver sample", "metamorphic" and "seed-set hash" are explained in a tooltip on first use.
- At 360 px the failure groups and the release result list stack with no horizontal scroll; group headers and the probe Restore button are 44 px.
- Axe clean (no serious/critical) with the probe dialog open; a blocked state is announced as the word "blocked", and each group's accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** a nightly harness samples a seeded set; a blocking report has named failure groups; a release result is a list of gate entries.
- **Likely misconception:** "The nightly report was printed, so it was reviewed." Printing is not gating; it must be a blocking entry the release result actually consults.
- **First success:** open one blocked nightly report, see its failure groups, and find the nightly entry in the release result.
- **Teaching order:** samples -> blocked -> groups -> artifact -> wiring -> regression probe.
- **Safe practice:** the probe lowers samples or tampers with a driver on a copy; restore is one action.

## Usability risks

- **A green nightly badge hides `blocked: true`** - prevention: the badge is driven by `blocked`, and the groups are always expandable; recovery: open the report.
- **The artifact is dead code** - prevention: the artifact panel lists its consumers or says "none"; recovery: file a finding.
- **A metadata check is mistaken for execution** - prevention: the wiring panel distinguishes "runs" from "checks a script exists"; recovery: file a finding.
- **A small run passes because minimums are not required** - prevention: show the sample counts beside the minimum; recovery: file a finding.
- **A seed that was never run shows the previous report as if it were fresh** - prevention: the card labels the report with the seed it ran under and the field with the pending value; recovery: rerun before reading.
- **A probe that fails to flip `blocked` is dismissed as flaky** - prevention: the probe card keeps the expected and observed states side by side; recovery: file a finding from the card.

## Emotional experience and pacing

- **Before:** skepticism - a nightly log is easy to trust and easy to ignore.
- **During:** diligence, with a watchful satisfaction as each failure group is opened.
- **After:** confidence when the gate is wired and blocking; concern when it was only printed.
- **Peak and ending:** the peak is the regression probe actually holding a release; the ending is a wired nightly gate or a filed finding.

## Juice and feedback moments

- **Nightly gate passes** (level 1): the card settles with its seed-set hash; reduced motion: instant settle; sound: none.
- **A regression blocks** (level 2): a calm amber card with the failure groups; reduced motion: static card; sound: one low note, opt-in.
- **Release held by the nightly gate** (level 3): a static stamp on the release result entry; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see the nightly gate, or only operators?
- How many examples and driver samples are enough to trust a night?
- Should the nightly block every release, or only releases whose season it covers?
- How do we present a flaky nightly without letting "it usually passes" become the norm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The nightly card shows the master seed, example count and driver samples actually executed.
- [ ] The blocking report shows `blocked`, each failure group and the seed-set hash.
- [ ] A regression probe flips `blocked` and produces a nonzero exit.
- [ ] The nightly artifact has a consumer, or its absence is shown as a finding.
- [ ] The release workflow runs the nightly gate and lists it as a blocking entry.
- [ ] No raw driver id, hash or script name appears without a plain name on the nightly card.
- [ ] The master seed and sample counts are whole-number, bounded, defaulted and labelled with their minimums.
- [ ] The nightly entry is visible in the release result list before the attempt and in its receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test lowers the samples and asserts `blocked` flips and the run exits nonzero.

## Core dependencies (out of scope)

- The nightly harness, its sample counts and the nightly artifact builder are validity authority.
- Validity gate evaluation and the release workflow decide publication; the UI displays the result.
- Baseline regression evidence is engine/validity authority; the UI shows whether it reached V1-V9.
