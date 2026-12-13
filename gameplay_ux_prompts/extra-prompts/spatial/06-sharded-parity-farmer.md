# Sharded-parity farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/06-sharded-parity-farmer.md`. Focus: the Guided Farm experience of checking that the night close really computes the same answer two ways.

## Player fantasy

The day is over and the farm does its night arithmetic - the part you never see. You get to open the hood and compare two ways of doing it: the careful reference pass and the parallel pass. Their fingerprints either match or they do not, and the panel tells you which, without dressing up a timing number as proof.

## Goals

- **Know what is compared**: two night-close implementations on the same input, not a farm feature and not a worker-count experiment.
- **See both fingerprints**: the reference digest and the parallel digest side by side, in a copyable form.
- **Know the shard count**: the parallel path runs one shard, and the panel says so instead of implying multi-worker parity.
- **Know the scope**: the check is a benchmark computation and does not change the farm, and the panel says that too.
- **Get a verdict, not a number**: match, differ or insufficient evidence - never a bare timing figure.
- **Keep a difference**: a mismatch can be pinned to the season report and filed with both values.
- **Leave evidence**: a season report entry that shows what was compared, at what shard count, with what result.

## Where it appears

- **Guided Farm:** the season summary's Night close check badge, the Records Integrity desk, the comparison card and the Season report entry it can be pinned to.
- **Manual:** the validity and performance tool form with the `grid_night_close` sample read.
- **AI cockpit:** the job detail shows both close paths, their fingerprints, the shard count and the verdict.

## Core loop

1. **Notice** the Night close check badge on the season summary.
2. **Choose** to open it and read the two columns.
3. **Confirm** nothing is committed - this is an inspection - or pin the result to the season report.
4. **See** the fingerprints match or differ, with the single-shard note beside them.
5. **Plan** the next step: close the report if they match, or file a finding with both values if they differ.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the night-close check | Season summary | Season | Reference and parallel columns with fingerprints |
| Compare fingerprints | Check card | - | A match, differ or insufficient stamp |
| Read the shard count | Check card | - | The shard count used, with its limitation stated |
| Pin to the season report | Check card | - | A permanent report entry with the verdict |
| File a finding | Check card > Differ | Note | A pinned entry with both fingerprints and the note |
| Open evidence detail | Check card > Details | - | Input id, both digests and the run-state note |

## Screens and panels

- **Comparison card:** two columns, "Reference" and "Parallel (1 shard)", with the input id and the verdict beneath.
- **Fingerprint row:** a short grouped hash with a copy action and a "match" or "differ" stamp.
- **Scope note:** "This check compares two implementations on the same input. It does not change your farm."
- **Shard note:** "The parallel path ran one shard. This is not a multi-worker test."
- **Verdict banner:** green "Night close matches" or amber "Night close differs" with the finding action.
- **Empty state:** "No night-close check for this season yet. It appears after a full day closes."

## Feedback and consequences

- **Before commitment:** the card states what will be compared and which input it uses.
- **After commitment:** the verdict and both fingerprints, plus the shard count.
- **Warnings:** "Single shard - not a multi-worker parity claim" and "This check does not affect your farm."
- **Never hide:** a difference, or the fact that the check is benchmark-only and cannot settle anything by itself.

## Progression and unlocks

- **New player:** no parity card, only the season summary.
- **Mid game:** the card appears after the first full day close.
- **Later:** pinning to the report and filing a finding.

## Failure and recovery

- "The check did not run." -> retry from the report.
- "The two fingerprints differ." -> file a finding; keep both values.
- "The parallel path ran one shard." -> the card says so; no multi-worker claim is made.
- "This result is a timing number only." -> mark it insufficient evidence instead of a verdict.

## Workers and automation

This is not a worker feature: the comparison runs automatically and the player reviews it. Automation may pin a matching check to the report, but it never hides a difference and never turns a single-shard result into a parity claim.

## Accessibility and comfort

- Hashes are shown in monospace groups of four characters with a short readable prefix and a copy shortcut.
- Match and differ carry an icon and a word, not only color.
- Keyboard moves across columns and rows; the copy action is available without a pointer.
- Reduced motion keeps the stamps static; sound is opt-in.
- "Shard" is explained as "a slice of the night computation" on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows the same calculation can be done two ways and that a fingerprint identifies a result.
- **Likely misconception:** "Parallel and reference are different math." The correction is the verdict: they must produce the same result, and the check is what proves it.
- **First success:** seeing two fingerprints match.
- **Teaching order:** what the night close is, two implementations, the fingerprint, the single-shard limit, the verdict.
- **Safe practice:** the check is read-only; there is nothing to break.

## Usability risks

- **"Match" is read as "the farm is correct"** - prevention: the scope note says it compares two implementations only; recovery: link back to the season report.
- **A single shard is read as multi-worker proof** - prevention: the shard note appears wherever the result does; recovery: no claim is made.
- **Trust risk: a timing number is published as parity** - prevention: only fingerprints and a verdict count as evidence; recovery: mark it insufficient.
- **The hash is unreadable** - prevention: a short prefix plus copy; recovery: the details view with both full values.

## Emotional experience and pacing

- **Before:** skepticism about the invisible night.
- **During:** comparing two columns and noticing the shard count.
- **After:** confidence when they match; concern when they do not.
- **Peak and ending:** the verdict stamp is the peak; the ending is a pinned check or a filed finding. Remove blind trust.

## Juice and feedback moments

- **Fingerprints match** (level 2): both columns stamp "match" and a soft line joins them; reduced motion: static stamp; sound: one clean tone.
- **Fingerprints differ** (level 2): an amber split line and a "file finding" chip; reduced motion: static; sound: a low note, opt-in.
- **Pinned to report** (level 1): the card snaps into the report list; reduced motion: instant; sound: none.

## Open questions

- Should players ever see hashes, or only the verdict?
- Is a single-shard comparison worth showing at all?
- Who acts on a mismatch in a single-player season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The check compares two implementations on the same input and shows both fingerprints.
- [ ] The verdict is match, differ or insufficient - never a bare timing number.
- [ ] The single-shard limitation is stated wherever the result appears.
- [ ] The card states that the check does not change the farm.
- [ ] A difference can be pinned and filed with both values.
- [ ] No worker-count control is shown or implied.

## Core dependencies (out of scope)

- The night-close kernels, shard keys and the fingerprint function are engine-owned.
- The harness and the publication of its sample are validity-owned; the UI displays the result.
- Multi-worker parity beyond one shard is an engine capability, not a UI choice.
