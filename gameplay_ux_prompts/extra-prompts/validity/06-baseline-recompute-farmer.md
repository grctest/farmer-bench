# Baseline recompute - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/06-baseline-recompute-farmer.md`. Focus: the Guided Farm / evidence experience of re-running a baseline from its committed seed instead of trusting supplied NAV and finalHash.

## Player fantasy

You are the auditor who refuses to take the bank's word for the balance. A supplied net asset value and final hash are claims, not facts - so you re-run the committed seed yourself and check both. A convenient number with no rerun behind it should bounce, and you get to be the one who bounces it.

## Goals

- **Know the seed:** each baseline names the committed seed that defines it.
- **Treat supplied values as claims:** NAV and finalHash arrive as input to verify, never as authority.
- **Reproduce the run:** a seed-1 rerun actually reproduces the baseline run.
- **Check the hash:** the recomputed finalHash is compared to the supplied one.
- **Check the NAV:** the recomputed NAV is compared to the supplied one - a matching hash alone is not enough.
- **Trust probe:** a favorable NAV/finalHash with no rerun artifact is rejected, not accepted.
- **Fail closed:** the release gate refuses an unverified claim and says which field failed.
- **Know what is authoritative:** supplied evidence is never silently treated as verified.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Baselines card, the run report's Baselines section, and the baseline gate row on the release panel.
- **Manual:** the validity forms for reading a baseline input and triggering a rerun - brief.
- **AI cockpit:** the job detail showing the seed, the supplied claims and the recomputed fields - brief.

## Core loop

1. **Notice** the Baselines card: verified, mismatched or unverified, with the committed seed.
2. **Open** a baseline and read the supplied NAV and finalHash, each labelled as a claim.
3. **Rerun** from the committed seed.
4. **Compare** hash and NAV, field by field, against the rerun.
5. **Probe** trust: supply favorable values with no rerun artifact.
6. **Attempt** release and read the denial naming the unverified or mismatched field.
7. **Restore** and re-run, or file a finding if the supplied values were ever accepted.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open baseline evidence | Integrity > Baselines | Run | Baseline card with seed and claim state |
| Inspect a supplied claim | Baseline row | Field (NAV, finalHash) | Value, source and whether a rerun artifact exists |
| Rerun the baseline | Baselines > Rerun | Committed seed | Recomputed NAV and finalHash |
| Compare the hash | Comparison table | - | Match or mismatch with both values |
| Compare the NAV | Comparison table | - | Match or mismatch with both values |
| Run the trust probe | Baselines > Probe (labelled test) | Favorable NAV/finalHash, no artifact | Expected: rejected as unverified |
| Attempt release | Release > Publish | - | Denied with the failing field, or released |
| Remove the probe | Probe banner > Remove | - | Supplied claims return to their real state |
| File a finding | Baselines > File finding | Field or probe | A finding attached to the run |

- **Control notes:** the baseline is a picker showing its committed seed, never a typed baseline id; Rerun is the one primary action, the trust probe is separate and labelled, and the comparison table is read-only.
- **Bounds and defaults:** NAV is currency and finalHash is a hash, each in its own row with a unit; supplied values are prefilled but always labelled "supplied - unverified".

## Screens and panels

- **Baseline card:** baseline id, committed seed, supplied NAV and finalHash, recomputed NAV and finalHash, and state (verified / mismatch / unverified / not recomputed).
- **Claim drawer:** where a supplied value came from, when, and whether any rerun artifact backs it.
- **Comparison table:** field, supplied value, recomputed value, delta, unit, and state - one row each for NAV and finalHash.
- **Trust probe card:** explains that favorable values are supplied with no artifact, states the expectation ("release must stay blocked"), and what acceptance would mean ("a finding").
- **Release gate row:** "Fail-closed on unverified claims" or "Accepts supplied values - advisory", never an ambiguous checkmark.
- **Empty state:** "No baseline evidence for this run. Rerun the committed seed to verify one."

## Feedback and consequences

- **Before commitment:** supplied values are labelled "supplied - unverified" until a rerun exists; the probe is marked as a test.
- **After commitment:** a mismatch names the field and both values; a release denial names the unverified claim it refused.
- **Hash is not enough:** a matching finalHash with a mismatched NAV is still shown as blocked, with the NAV row highlighted.
- **Honest unavailable:** no rerun artifact means "not recomputed" - never "matches" and never a zero.
- **Never hide:** a supplied value with no artifact, a mismatched field, or a gate that accepts supplied values.
- **Deal before commitment:** the supplied NAV and hash with their source, and the absence of a rerun artifact, are shown before Rerun starts; the probe states "release must stay blocked".
- **Receipt in place:** the rerun keeps "seed 1 - NAV 48,300 (supplied 52,000) - finalHash 4c1e... (match)" in the card with the gate status.

## Progression and unlocks

- **New player:** sees "baseline: verified / unverified" on the run report.
- **Mid game:** the comparison table unlocks after the first release attempt.
- **Later:** the trust probe and finding workflow unlock.
- **Expert:** baseline history across runs, with supplied versus recomputed values preserved.

## Failure and recovery

- "Supplied NAV 52,000 does not match recomputed 48,300." -> Rerun or reject the claim; the row stays visible.
- "The supplied finalHash matches but the NAV does not." -> Release stays blocked; fix the claim, do not celebrate the hash.
- "There is no rerun artifact for this baseline." -> Run the committed seed; the claim remains unverified.
- "Supplied values were accepted without a rerun." -> That is a finding, not a retry.
- Removing the probe restores the exact prior state; nothing published is edited.

## Workers and automation

The rerun can be a job. The job view shows the committed seed, the artifact it produced and the fields it compared, so an automated rerun cannot be mistaken for a supplied value.

## Accessibility and comfort

- Keyboard path through the baseline card, comparison table and probe dialog; focus returns to the originating row.
- Verified, mismatched, unverified and not-recomputed states use icon + text, never color alone.
- Currency and hashes use tabular figures with units; hashes are copyable in full and wrap visually without truncation.
- Reduced motion: no count-up on recomputed values; the settled number appears directly.
- "Baseline", "finalHash", "NAV" and "supplied claim" are explained in a tooltip on first use.
- 360 px: the comparison table becomes two field cards (NAV, finalHash), each stacking supplied, recomputed and delta.
- Axe: verified, mismatch and unverified are words in the accessible name; hashes wrap without truncation and stay copyable.

## Player mental model and learnability

- **Prerequisites:** a baseline is a reference run from a committed seed; a supplied value is an input claim; recomputation is an independent check.
- **Likely misconception:** "A matching finalHash means the baseline is verified." NAV must match too, and both need a rerun artifact.
- **First success:** rerun one baseline and see hash and NAV compared in the same table.
- **Teaching order:** seed -> supplied claim -> rerun -> hash check -> NAV check -> trust probe.
- **Safe practice:** the trust probe is labelled, reversible, and cannot publish anything.

## Usability risks

- **Supplied values are accepted as truth** - prevention: an "unverified" state until a rerun exists; recovery: rerun from the committed seed.
- **A hash match is mistaken for a full match** - prevention: each field has its own row and the gate blocks on either; recovery: inspect the NAV row.
- **A favorable number is trusted because it is convenient** - prevention: show its source and the missing artifact beside it; recovery: reject the claim and file the gap.
- **A missing artifact reads as a match** - prevention: a distinct "not recomputed" state; recovery: run the baseline.
- **A hash match mistaken for a full match** - prevention: the NAV row carries its own state and the gate blocks on either; recovery: inspect the NAV row.
- **A disabled Rerun with no reason** - prevention: when the committed seed is unavailable the button says so and links the baseline detail; recovery: file the gap as a finding.

## Emotional experience and pacing

- **Before:** skepticism - the supplied number is a claim wearing a number's clothes.
- **During:** diligence, with a satisfying tension as the rerun lands and the fields line up - or do not.
- **After:** confidence when both fields match; sharp concern when a favorable claim was about to pass.
- **Peak and ending:** the peak is the trust probe bouncing; the ending is a verified baseline or a filed finding.

## Juice and feedback moments

- **A field matches** (level 1): the row settles with both values; reduced motion: instant settle; sound: none.
- **Mismatch or trust probe rejected** (level 2): a calm amber card with the field and both values; reduced motion: static card; sound: one low note, opt-in.
- **Baseline verified at release** (level 3): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see baseline evidence, or only operators and researchers?
- Are both finalHash and NAV required, or is one field sufficient for some baselines?
- What happens when the committed seed is lost - is the baseline permanently unverified?
- Should a supplied value ever be accepted for convenience, and what warning would that need?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Supplied NAV and finalHash are labelled as claims and shown next to recomputed values.
- [ ] A mismatched hash or NAV blocks release and names the field.
- [ ] Supplied values without a rerun artifact are rejected as unverified.
- [ ] A missing rerun artifact shows "not recomputed", never a match.
- [ ] A gate that accepts supplied values is labelled advisory and never shown as passing.
- [ ] Supplied NAV and finalHash are labelled as claims beside the recomputed values, each in its own row with a unit.
- [ ] A matching hash with a mismatched NAV is still shown as blocked, with the NAV row highlighted.
- [ ] No rerun artifact reads "not recomputed", never "matches".
- [ ] The trust probe's rejection is visible in place, and removing it restores the prior state.
- [ ] At 360 px no horizontal overflow, and axe is clean with the probe dialog open.

## Core dependencies (out of scope)

- Baseline definitions, committed seeds and the recomputed-baseline gate are validity authority.
- The baseline rerun and the supplied-input parsing are engine authority; the UI displays their results.
- The release workflow consumes the gate verdict; the UI shows it and its reasons.
