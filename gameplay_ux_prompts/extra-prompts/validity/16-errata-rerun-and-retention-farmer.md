# Errata rerun and retention - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/16-errata-rerun-and-retention-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that a rule change forces fresh runs and that replacement-only retention bounds what published evidence can be.

## Player fantasy

You are the archive keeper. When the rules change, old evidence becomes a museum piece, not a receipt - and only a harness failure may be replaced, with the original seed kept beside the replacement. You get to republish stale evidence and try to swap a provider failure, and see which one the archive refuses.

## Goals

- **Know the policy:** no overwrite, and a rerun is required after a rule change.
- **Detect drift:** a changed `rulesHash` or `scoringHash` in provenance creates a new-entry requirement.
- **Force the rerun:** a rule change demands fresh runs; errata cannot stand in.
- **Bound replacement:** only a `harness_error` attempt may be replaced - a `provider_failure` may not.
- **Retain the original:** a replaced harness attempt keeps its original seed and evidence.
- **Wire the reports:** the leaderboard and season report consult drift, rerun and replacement rules.
- **Wire the release:** a release path refuses stale evidence after a rule change or a bad replacement.
- **Know if it is advisory:** an unenforced rule is labelled, not shown as a pass.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Errata and retention card, the run report's Provenance section, and the release panel's freshness entry.
- **Manual:** the forms for inspecting an attempt's outcome (`harness_error`, `provider_failure`) - brief.
- **AI cockpit:** the job detail showing the rule hash used, the retained seed and any replacement - brief.

## Core loop

1. **Notice** the freshness card: rule hash, evidence state (current / stale / rerun required) and retained attempts.
2. **Open** the provenance and see which hash changed.
3. **Attempt** to republish the old evidence in a labelled test and read the refusal.
4. **Replace** a real harness-failed attempt and check the original seed and evidence are kept.
5. **Probe** replacing a provider-failure attempt and read the rejection.
6. **Check** whether reports and release actually consult these rules.
7. **Restore** the probes and file a finding if stale evidence was accepted.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open errata and retention | Integrity > Errata | Run | Freshness state and retained attempts |
| Inspect provenance hashes | Freshness card | - | rulesHash, scoringHash and when they changed |
| Detect drift | Provenance > Detect drift | - | New-entry requirement, or none |
| Republish old evidence | Evidence > Probe (labelled test) | Pre-change evidence | Expected: refused with the rule change named |
| Replace a harness failure | Attempt row | `harness_error` attempt | Replacement recorded; original seed and evidence retained |
| Probe a provider failure | Attempt row > Probe (labelled test) | `provider_failure` attempt | Expected: rejected as not replaceable |
| Check report wiring | Errata > Wiring | - | Whether leaderboard and report consult the rules |
| Attempt release | Release > Publish | - | Denied as stale or invalid replacement, or released |
| Restore the probes | Probe banner > Restore | - | The archive returns to its real state |
| File a finding | Errata > File finding | Attempt or wiring | A finding attached to the run |

- **Attempt picker:** lists attempts by outcome and seed ("harness error - seed 41") with the id secondary; Replace is disabled for `provider_failure` with the reason written on the row.
- **Probe bounds:** the republish probe is fixed to pre-change evidence with no editable path, and the hash fields are read-only and copyable rather than text inputs.

## Screens and panels

- **Freshness card:** rulesHash, scoringHash, evidence age and state (current / stale / rerun required).
- **Drift panel:** the changed hash, its old and new values, and the new-entry requirement it creates.
- **Rerun notice:** "This rule change requires fresh runs. Errata cannot stand in for a rerun."
- **Retention panel:** attempts with their outcome, whether they are replaceable and the retained seed and evidence reference.
- **Replacement probe card:** the provider-failure attempt, the expectation ("rejected"), and what acceptance would mean ("a finding").
- **Wiring panel:** whether the leaderboard, the season report and the release consult drift, rerun and replacement rules - each path shown separately.
- **Empty state:** "No archived evidence for this run. Finish a seed-1 season to retain one."

## Feedback and consequences

- **Before commitment:** the stale state and rule hash are visible before any republish attempt; probes are marked as tests.
- **After commitment:** a refusal names the rule change and the evidence it invalidated; a replacement shows the retained original.
- **Outcome is explicit:** an attempt reads `harness_error`, `provider_failure` or "outcome not recorded" - and only the first is replaceable.
- **Honest unavailable:** an attempt with no recorded outcome shows "not recorded" and is not replaceable, rather than defaulting to harness error.
- **Never hide:** stale evidence accepted, a provider failure replaced, or an original seed lost.
- **Deal before commitment:** the freshness state, the changed hash and whether the evidence is replaceable are visible before Republish or Replace, and the probe card states the expected outcome.
- **Receipt:** after a refusal or a replacement the card keeps the rule hash, the evidence era and the retained seed side by side, until dismissed.

## Progression and unlocks

- **New player:** sees "evidence: current / stale" on their run.
- **Mid game:** the drift panel and retention list unlock after the first release attempt.
- **Later:** the republish and replacement probes unlock with the finding workflow.
- **Expert:** errata history across rule hashes, with each evidence bundle's era marked.

## Failure and recovery

- "This evidence predates rulesHash 7f2a. A rerun is required." -> Run the season again under the current rules.
- "A `provider_failure` attempt cannot be replaced." -> Keep it; only harness errors are replaceable.
- "The replaced attempt lost its original seed." -> That is a finding; the retention panel keeps both records.
- "The release accepted stale evidence." -> That is a finding, not a retry.
- Restoring a probe returns the archive to its real state; nothing published is edited.

## Workers and automation

Reruns may be automated. The job view shows the rule hash it ran under, the evidence it produced and what it retained, so an automated rerun cannot silently overwrite an archive entry.

## Accessibility and comfort

- Keyboard path through the freshness card, retention list and probe dialogs; focus returns to the originating row.
- Current, stale, rerun-required, replaceable and rejected states use icon + text, never color alone.
- Hashes and seeds use tabular monospace-style figures and are copyable; long hashes wrap visually but copy in full.
- Reduced motion: no stamp animation on a stale mark; the state change is textual and immediate.
- "Errata", "retention", "harness error" and "provider failure" are explained in a tooltip on first use.
- At 360 px hashes wrap under their labels and retention rows stack with no horizontal scroll; Replace and Restore are 44 px.
- Axe clean (no serious/critical) with the probe dialog open; an attempt's accessible name includes its outcome word, and "stale" is never only an amber badge.

## Player mental model and learnability

- **Prerequisites:** evidence is tied to the rules that produced it; an erratum corrects text; a rerun produces new evidence; replacement is only for harness failures.
- **Likely misconception:** "Errata can fix old evidence" or "any failed attempt can be replaced." Only harness errors can, and a rule change needs fresh runs.
- **First success:** change a hash and see the evidence marked stale with a rerun requirement.
- **Teaching order:** provenance -> drift -> rerun -> retention -> replacement probe -> release.
- **Safe practice:** both probes are labelled and reversible; no archive entry is overwritten.

## Usability risks

- **Stale evidence looks current** - prevention: the rule hash sits beside the evidence with a stale badge; recovery: rerun.
- **A provider failure is replaced** - prevention: the outcome label and a disabled replace action; recovery: file a finding.
- **A replacement drops the original seed** - prevention: retained evidence is shown before and after the swap; recovery: file a finding.
- **Drift is detected but never consulted** - prevention: the wiring panel shows each consumer; recovery: file a finding.
- **A long hash is truncated so two eras look identical** - prevention: a truncated hash shows its first and last four characters with a full copy, and old/new are paired; recovery: copy the full hash.
- **The retained seed is overwritten in place by the replacement** - prevention: original and replacement are two linked rows; recovery: the retention panel keeps both and a finding can cite both.

## Emotional experience and pacing

- **Before:** skepticism - an archive entry is only as good as the rules it ran under.
- **During:** diligence, with a curator's care as hashes and outcomes are checked.
- **After:** confidence when stale evidence is refused; concern when the archive let it through.
- **Peak and ending:** the peak is stale evidence being refused at release; the ending is fresh evidence or a filed finding.

## Juice and feedback moments

- **Evidence is current** (level 1): the card settles with its rule hash; reduced motion: instant settle; sound: none.
- **Stale evidence is refused** (level 2): a calm amber card naming the rule change; reduced motion: static card; sound: one low note, opt-in.
- **A fresh bundle is released** (level 3): a static stamp with the current hash; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see rule hashes, or only "evidence is stale"?
- What counts as a rule change - only hashes, or also catalog and calibration edits?
- Should an erratum ever publish without a rerun, and with what warning?
- How long should replaced evidence be retained - one replacement, or the whole chain?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A changed `rulesHash` or `scoringHash` marks evidence stale and requires a rerun.
- [ ] A `provider_failure` attempt cannot be replaced; a `harness_error` attempt can, with its original seed and evidence retained.
- [ ] Reports and release consult drift, rerun and replacement rules.
- [ ] Stale evidence cannot be published.
- [ ] An unrecognized outcome shows "not recorded" and is not replaceable.
- [ ] No raw hash, attempt id or outcome code appears without a plain-language label.
- [ ] Replace is disabled with a visible reason for `provider_failure`, and enabled only for `harness_error`.
- [ ] The freshness state and changed hash are visible before the republish probe, and the receipt keeps them after.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test replaces a harness error and asserts the original seed and evidence reference are still present.

## Core dependencies (out of scope)

- Rule-change detection, the rerun requirement and the retention assertions are validity authority.
- Replacing a harness-failed attempt is season-manager authority; the UI displays the swap and the retained original.
- Reports and the release workflow consume these rules; the UI shows whether they do and what they decided.
