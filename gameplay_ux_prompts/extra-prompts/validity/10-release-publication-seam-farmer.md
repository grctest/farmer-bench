# Release publication seam - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/10-release-publication-seam-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that a season report cannot be published without V1-V9 and with thin dominance evidence.

## Player fantasy

You are the editor before the season report goes out. Every validity gate V1-V9 must be accounted for, and the dominance evidence behind the result must be thick enough - or the report does not ship. You get to press publish with the defaults and find out whether the seam holds or the report slips out anyway.

## Goals

- **See the preconditions:** the release command surface and everything publication requires.
- **Route the commands:** the release commands are registered and reachable from a seed-1 run.
- **Build on settled results:** the season leaderboard consumes settled, rankable results only.
- **Collect the evidence:** the report includes each V1-V9 status and the dominance seed count.
- **Record, not prose:** writing the report stores the gates and evidence, not just a narrative.
- **Call the gate:** the report or release path actually calls the validity release report.
- **Probe the default:** the default dominance seed count cannot satisfy V7's minimum without an explicit override.
- **Fail closed:** publication is denied with the failing gate and the shortfall named.

## Where it appears

- **Guided Farm / evidence view:** the Runs page's Season report card, the release panel's publication preconditions, and the Integrity desk's Release seam row.
- **Manual:** the release forms for building and inspecting a report - brief.
- **AI cockpit:** the job detail showing the release command, the gates it called and the dominance count - brief.

## Core loop

1. **Notice** the Season report card: gate summary, dominance count and whether the report is written or published.
2. **Open** the preconditions and walk V1-V9, each with its state and evidence.
3. **Inspect** the dominance evidence: seeds collected against the minimum.
4. **Build** the report and check that gates and evidence are recorded.
5. **Probe** publication with the default dominance count in a labelled test.
6. **Read** the denial naming V7 and the shortfall.
7. **Collect** more evidence or set an explicit override, then publish - or file a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open season report | Runs > Season report | Run | Gate summary, dominance count, report state |
| Inspect a gate | Preconditions list | Gate id (V1-V9) | What it checks, its state and evidence |
| Inspect dominance evidence | Dominance panel | - | Seeds collected, minimum, shortfall |
| Build the report | Season report > Build | Season results | A written report with gates and evidence recorded |
| Probe the default | Release > Probe (labelled test) | Default dominance seeds | A publish attempt that V7 must block |
| Set dominance seeds | Release > Dominance | Explicit seed count | The count used for the next attempt |
| Attempt publication | Release > Publish | Report | Denied with the gate and shortfall, or published |
| File a finding | Release seam > File finding | Gate or probe | A finding attached to the run |

## Screens and panels

- **Publication preconditions card:** V1-V9 rows with id, name, state (pass / fail / missing verifier / not run) and an evidence link, plus the dominance count against its minimum.
- **Dominance panel:** "2 of 4 required seeds" with the shortfall named and whether the value was default or explicit.
- **Report preview:** the season leaderboard and evidence sections, with a "prose only - no gate statuses recorded" warning if the write skipped them.
- **Report state chip:** distinct values for drafted, written and published - never one ambiguous "done".
- **Publish dialog:** what will be published, the gate summary and the dominance count, before confirmation.
- **Denial banner:** "Publication blocked: V7 needs at least 4 dominance seeds; this report has 2." with a link to the dominance panel.
- **Empty state:** "No season report yet. Finish a seed-1 season to build one."

## Feedback and consequences

- **Before commitment:** the gate summary and dominance shortfall are visible before a publish attempt; the probe is marked as a test.
- **After commitment:** a denial names the gate and the shortfall; a publication shows the report reference and the gate summary it carried.
- **Written is not published:** a written report is labelled "written - not published" until the release path succeeds.
- **Honest unavailable:** a gate with no verifier result shows "missing verifier" - never pass, never blank.
- **Never hide:** a bypassed validity call, a prose-only report, or a default dominance count that was overridden.

## Progression and unlocks

- **New player:** sees "season report: ready / blocked" on their run.
- **Mid game:** the V1-V9 preconditions list unlocks after the first season.
- **Later:** the dominance probe and the finding workflow unlock after a first publish attempt.
- **Expert:** publication history across seasons, with the gate summary and dominance count of each.

## Failure and recovery

- "Publication blocked: V7 needs at least 4 dominance seeds; this report has 2." -> Collect more seeds or set an explicit dominance count; the panel stays visible.
- "The report was written without calling the validity release report." -> That is a finding; the preconditions card shows "not called".
- "The report records prose but no gate statuses." -> Rebuild the report; the preview marks the missing sections.
- "Publication succeeded with 2 dominance seeds." -> That is a finding, not a retry.
- The report and its evidence are never edited by a failed attempt.

## Workers and automation

The release workflow may run as a job. The job view shows the command, the gates it called and the dominance count it used, so an automated release cannot skip the gate silently.

## Accessibility and comfort

- Keyboard path through the preconditions list, dominance panel and publish dialog; focus returns to the originating row.
- Gate states use icon + text, never color alone; V-ids are always paired with a plain name.
- Counts and seed numbers use tabular figures; gate ids and report references are copyable.
- Reduced motion: no animation on the publication seal; the state change is textual and immediate.
- "Dominance seeds", "validity gate", "written" and "published" are explained in a tooltip on first use.

## Player mental model and learnability

- **Prerequisites:** a season report summarizes a season; publication is a release action with preconditions; V1-V9 are validity gates; dominance evidence is more than one seed.
- **Likely misconception:** "Writing the report publishes it." Writing is not gating; publication needs the validity report and enough dominance seeds.
- **First success:** open the report and see V7 blocked by the default seed count.
- **Teaching order:** report -> gates -> dominance -> publish attempt -> denial.
- **Safe practice:** the dominance probe is a labelled attempt that cannot publish anything.

## Usability risks

- **The write path bypasses the gate** - prevention: the preconditions card shows whether the validity release report was called; recovery: file a finding.
- **The default dominance count looks sufficient** - prevention: show "2 of 4" and disable publish; recovery: set an explicit count after collecting seeds.
- **A written file reads as published** - prevention: distinct drafted / written / published states; recovery: open the release status.
- **The report is prose only** - prevention: a section completeness check in the preview; recovery: rebuild and record gates.

## Emotional experience and pacing

- **Before:** skepticism - a season report is a story until its gates are shown.
- **During:** diligence, with a editorial tension as V1-V9 are walked and the dominance count is checked.
- **After:** confidence when the report publishes with a full gate summary; concern when the seam lets something through.
- **Peak and ending:** the peak is the publish attempt denied by V7; the ending is a published report or a filed finding.

## Juice and feedback moments

- **A gate passes** (level 1): the row settles with its id and verifier; reduced motion: instant settle; sound: none.
- **Publication denied** (level 2): a calm amber banner with the gate and shortfall; reduced motion: static banner; sound: one low note, opt-in.
- **Season report published** (level 3): a static seal with the report reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see V1-V9, or only the combined publication verdict?
- Is four the right dominance minimum, and should it vary with season length?
- Should an explicit override be possible at all, and who may use it?
- What belongs in a season report versus the release panel - where does a reader expect each?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The report shows all V1-V9 statuses and the dominance seed count before publication.
- [ ] The default dominance count cannot satisfy V7 without an explicit override.
- [ ] Publication calls the validity release report, and a bypass is visible as a failure.
- [ ] A written report is never shown as published.
- [ ] A prose-only report is flagged before it can be published.

## Core dependencies (out of scope)

- The release commands and the release workflow are release authority.
- Season leaderboard building, evidence collection and report writing are report authority.
- The validity release report, the V1-V9 definitions and the V7 dominance minimum are validity authority; the UI displays their verdicts.
