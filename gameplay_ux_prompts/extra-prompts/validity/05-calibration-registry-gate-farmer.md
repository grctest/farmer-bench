# Calibration registry gate - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/05-calibration-registry-gate-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that the registry-claims path and the band-acceptance path agree before a release.

## Player fantasy

You are the double-entry auditor. Two independent ledgers - registry claims and band acceptance - must agree before a season is released, and you get to force a conflict between them. Does the release fail closed, or does the weaker ledger quietly win?

## Goals

- **See both paths:** registry claims and band acceptance, with the artifacts each one consumes.
- **Inventory the claims:** every calibration claim from a seed-1 run, tied to the rule and band it speaks about.
- **Build each verdict independently:** a registry verdict from claims, a band verdict from acceptance.
- **Surface disagreement:** if the paths disagree, say so - never let one verdict hide the other.
- **Skip probe:** remove the artifact one path consumes and confirm the other path cannot publish alone.
- **Fail closed:** a release under conflict is denied, and the denial names both verdicts.
- **Know what is enforced:** a path that is advisory rather than gating is labelled.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Calibration release card, the run report's Calibration section, and the calibration gate row on the release panel.
- **Manual:** the validity forms for inspecting a path and its claims - brief.
- **AI cockpit:** the job detail showing which path consumed which artifact and each verdict - brief.

## Core loop

1. **Notice** the two-path card: each path's verdict and whether they agree.
2. **Open** a path and read its inputs, its claims or bands, and when it last ran.
3. **Compare** the two verdicts on one screen, with neither path collapsed.
4. **Probe** by skipping one artifact in a labelled test.
5. **Attempt** release under the conflict and read the denial.
6. **Restore** the artifact and watch the paths agree again.
7. **File** a finding if a release ever succeeds while the paths disagree.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open calibration release | Integrity > Calibration release | Run | Two-path comparison and agreement state |
| Inspect a path | Path card | Registry or bands | Inputs consumed, verdict, last built |
| Build registry report | Registry path > Build | Claims | A registry release verdict |
| Build band report | Band path > Build | Band acceptance | An independent band verdict |
| Compare verdicts | Comparison header | - | Agreement, disagreement, or one path missing |
| Skip one artifact | Release > Probe (labelled test) | Artifact | One path loses its input; the other must not publish alone |
| Attempt release | Release > Publish | - | Denied with both verdicts, or released |
| Restore the artifact | Probe banner > Restore | - | Both paths re-evaluate |
| File a finding | Calibration release > File finding | Path or claim | A finding attached to the run |

- **Control notes:** the two paths are named choices ("registry claims", "band acceptance"), never raw path ids; the skip probe picks among consumed artifacts and shows the expectation, and Publish is disabled only with the reason on its face.
- **Bounds and defaults:** each verdict is pass, fail or not run with its last-built time; counts use tabular figures and artifact ids are copyable.

## Screens and panels

- **Two-path comparison:** path name, artifacts consumed, verdict (pass / fail / not run), last built, and the agreement state - side by side, never stacked behind a single summary.
- **Claim list:** claim id, rule, claimed support, the band it relates to, and whether the band verdict agrees with the claim.
- **Agreement banner:** "Paths disagree: registry says pass, bands say fail - release blocked." with each verdict linked.
- **Skip probe card:** choose the artifact to omit; it states the expectation ("the other path must not publish alone") and what a release would mean ("a finding").
- **Release attempt panel:** the artifact each path consumed and the final verdict, with the reason.
- **Gate status row:** "Both paths gate release" or the specific path that is advisory.
- **Empty state:** "No calibration release evidence for this run. Build both paths from a seed-1 season."

## Feedback and consequences

- **Before commitment:** both verdicts and their consumed artifacts are visible before release; the skip probe is marked as a test.
- **After commitment:** a denial names the disagreeing path and both verdicts; a release lists both verdicts as agreeing.
- **Honest unavailable:** a path that has not run shows "not run" - never pass, and never a blank that reads as success.
- **No weaker path:** a missing artifact on one path blocks release even if the other path passes.
- **Never hide:** a disagreement, a skipped artifact, or a path that is advisory rather than gating.
- **Deal before commitment:** the agreement banner states "paths disagree" before Publish, and the skip probe states "the other path must not publish alone".
- **Receipt in place:** the release attempt keeps both verdicts and consumed artifacts in the panel - an agreed release or a denial naming the disagreeing path.

## Progression and unlocks

- **New player:** sees "calibration release: ready / blocked" for their run.
- **Mid game:** the two-path comparison unlocks after the first release attempt.
- **Later:** the skip probe and the finding workflow unlock.
- **Expert:** the history of verdicts per path across runs, with disagreements marked.

## Failure and recovery

- "The registry path passed but the band path failed: release blocked." -> Open the band path and inspect the failing band.
- "This path's artifact is missing; the other path cannot publish alone." -> Restore the artifact or re-run the season.
- "Release published while the paths disagreed." -> That is a finding; the run and both verdicts stay visible.
- "One path is advisory; only the other gates." -> That is a finding; the gate status row stays amber.
- Every probe is reversible and leaves both verdicts intact.

## Workers and automation

Report building may run as a job. The job view shows which artifact each path consumed and each verdict, so an automated build cannot make one path silently disappear.

## Accessibility and comfort

- Keyboard path through both path cards and the probe dialog; focus returns to the originating card.
- Agreement, disagreement and not-run states use icon + text, never color alone; both verdicts are always written out.
- Artifact ids and claim ids are copyable; counts and values use tabular figures with units.
- Reduced motion: no animated transition when the agreement state changes; the new state appears directly.
- "Registry claim", "band acceptance", "verdict" and "advisory" are explained in a tooltip on first use.
- 360 px: the two path cards stack with their verdicts repeated, never a horizontally scrolling comparison.
- Axe: the agreement state is icon plus word; the probe banner is a live region and focus returns to the path card after restore.

## Player mental model and learnability

- **Prerequisites:** a release verdict can come from more than one evidence path; agreement means both paths reached the same decision.
- **Likely misconception:** "If one path passes, release is fine." The stricter path must win, and a missing artifact is not a pass.
- **First success:** build both reports and see them agree - or disagree - on one screen.
- **Teaching order:** paths -> inputs -> verdicts -> agreement -> skip probe -> release.
- **Safe practice:** the skip probe is labelled, reversible, and cannot publish anything.

## Usability risks

- **One path's verdict hides behind the other** - prevention: side-by-side cards with no shared collapse; recovery: open the hidden path from the banner.
- **A missing artifact is counted as a pass** - prevention: a distinct "not run" state; recovery: restore or re-run.
- **Disagreement is shown but release proceeds anyway** - prevention: release is disabled while the paths disagree; recovery: file a finding if it proceeds.
- **Claims are read as independent evidence** - prevention: each claim row shows the band it relates to and the band's verdict; recovery: open the band.
- **One verdict hidden behind the other** - prevention: side-by-side cards with no shared collapse; recovery: the banner links each verdict.
- **A "not run" path read as pass** - prevention: the row says "not run" and Publish stays disabled with that reason; recovery: build the missing path.

## Emotional experience and pacing

- **Before:** skepticism - two green checks are only convincing if they were reached independently.
- **During:** diligence, with a satisfying tension as the two verdicts are lined up.
- **After:** confidence when they agree; sharp concern when one path would have let a season through.
- **Peak and ending:** the peak is the skip probe exposing a path that can publish alone; the ending is an agreed release or a filed finding.

## Juice and feedback moments

- **Paths agree** (level 1): both verdict chips settle side by side with their inputs; reduced motion: instant settle; sound: none.
- **Paths disagree or skip conflict** (level 2): a calm amber banner with both verdicts; reduced motion: static banner; sound: one low note, opt-in.
- **Release accepted with both paths** (level 3): a static stamp naming both verdicts; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see both paths, or only the combined release verdict?
- When the paths disagree, which one is authoritative - or is the answer always "neither until a human explains it"?
- Can the two paths legitimately disagree, and how should that be explained rather than treated as a bug?
- How do we show "not run" so it never reads as "passed"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Both paths' verdicts and consumed artifacts are visible side by side.
- [ ] A disagreement blocks release and names both verdicts.
- [ ] Skipping one artifact cannot let the other path publish alone.
- [ ] A path that did not run shows "not run", never pass.
- [ ] An advisory path is labelled and never counted as gating.
- [ ] Paths are named by what they check; registry path ids stay out of labels.
- [ ] A missing artifact shows "not run" and cannot let the other path publish alone.
- [ ] The disagreement banner names both verdicts and blocks Publish visibly.
- [ ] A restore re-evaluates both paths in place, and the state change is announced.
- [ ] At 360 px no horizontal overflow, and axe is clean with the skip probe active.

## Core dependencies (out of scope)

- The calibration registry, its claims, the release gate and the report builder are engine authority.
- Band acceptance is validity authority; both verdicts are computed there, not in the UI.
- The release workflow consumes both paths; the UI displays the verdicts and their reasons.
