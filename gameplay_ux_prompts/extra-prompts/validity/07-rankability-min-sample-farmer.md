# Rankability and minimum sample - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md`. Focus: the Guided Farm / evidence experience of keeping unrankable outcomes off the leaderboard and stopping a small sample from being presented as a strong result.

## Player fantasy

You are the keeper of the leaderboard's honesty. Only outcomes that deserve a rank get one, and a promising average from three runs cannot wear the word "strong". You get to inject a harness-failed attempt and a too-small sample and watch whether the board shrugs - or blocks.

## Goals

- **See the rules:** the rankable outcomes and the minimum ranked sample are visible, not folklore.
- **Classify every outcome:** rankable or excluded, with a plain reason, from seed-1 runs.
- **Exclude for real:** a non-rankable outcome is removed from the leaderboard, not merely flagged.
- **Handle failure:** a harness-failed attempt is either legitimately replaced or stays excluded - never quietly ranked.
- **Build honestly:** the leaderboard consumes only rankable outcomes.
- **Block small samples:** fewer than five ranked runs cannot be published as a strong result.
- **Stop the strong claim:** no surface lets a small sample be dressed as a strong one.
- **Know if it is enforced:** an annotation that is only advisory is labelled as such.

## Where it appears

- **Guided Farm / evidence view:** the Leaderboard card, the run report's Ranking section, and the Integrity desk's Rankability row.
- **Manual:** the validity forms for inspecting an outcome and its exclusion reason - brief.
- **AI cockpit:** the job detail showing the ranked count, exclusions and any replaced harness failure - brief.

## Core loop

1. **Notice** the Leaderboard card: ranked runs, excluded outcomes and whether the sample is large enough.
2. **Open** an outcome and read its classification and reason.
3. **Inject** a harness-failed attempt in a labelled test.
4. **Build** the leaderboard preview and confirm the failed attempt is absent.
5. **Probe** a small sample by attempting a strong claim with fewer than five ranked runs.
6. **Read** the block: "3 of 5 ranked runs - this is not a strong result."
7. **Reset** the probe and publish only when the sample is sufficient - or file a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open leaderboard evidence | Leaderboard card | Board | Ranked count, excluded list, minimum sample |
| Inspect an outcome | Outcome row | Run or outcome | Classification, reason, board inclusion |
| Inject a harness failure | Ranking > Probe (labelled test) | Attempt | A failed attempt marked as a test |
| Replace the failed attempt | Failed-attempt row | Replacement | Swap recorded with its outcome and reason |
| Build leaderboard preview | Ranking > Build preview | - | Only rankable outcomes, with exclusions listed |
| Probe a small sample | Ranking > Probe (labelled test) | 1-4 ranked runs | A strong-claim attempt on an undersized sample |
| Attempt a strong claim | Ranking > Claim result | Claim text, sample | Blocked while below the minimum |
| Reset the probe | Probe banner > Reset | - | Ranked set returns to its real state |
| File a finding | Ranking > File finding | Outcome or probe | A finding attached to the run |

- **Control notes:** the outcome table filters by rankable state with the total kept visible; the claim dialog takes no typed sample - the ranked count is read from the board - and both probes are labelled and separate from Claim.
- **Bounds and defaults:** the sample meter reads "3 of 5 ranked runs" with the deficit named, and the claim button is disabled with the shortfall written under it.

## Screens and panels

- **Leaderboard card:** ranked runs, excluded outcomes, the minimum sample, and state (sufficient / small sample / no ranked runs).
- **Outcome table:** run, outcome, rankable yes/no, the reason, and whether it appears on the board.
- **Sample meter:** "3 of 5 ranked runs" with the deficit named, and "small sample - not a strong result" in plain words.
- **Exclusion list:** every excluded outcome with its reason, kept next to the board rather than hidden.
- **Failed-attempt panel:** the injected failure, its replacement, and whether the replacement entered ranking.
- **Strong-claim dialog:** the claim, the ranked sample behind it, and the block with the number of runs still needed.
- **Empty state:** "No ranked outcomes yet. Finish a seed-1 season to classify one."

## Feedback and consequences

- **Before commitment:** the sample size sits next to every score, and the strong-claim button states what it needs.
- **After commitment:** a block names the shortfall; an accepted claim shows the ranked sample it rests on.
- **Small is not strong:** an undersized sample is never rendered with the same styling or wording as a strong result.
- **Honest unavailable:** a run with no recorded outcome shows "no outcome recorded" - never rankable by default.
- **Never hide:** an excluded outcome that still appears on the board, a replaced harness failure that entered ranking, or a small-sample annotation that did not block.
- **Deal before commitment:** the ranked sample size sits next to the claim text before the player tries, so a small sample is visible before the block.
- **Receipt in place:** the attempt keeps "blocked: 3 of 5 ranked runs - 2 more needed", or the accepted claim with the ranked sample it rests on, beside the sample meter.

## Progression and unlocks

- **New player:** sees "ranked: yes / no" on their run.
- **Mid game:** the outcome table and sample meter unlock after the first completed season.
- **Later:** the harness-failure and small-sample probes unlock with the finding workflow.
- **Expert:** two boards can be compared with their sample sizes aligned.

## Failure and recovery

- "3 ranked runs - below the minimum of 5. This cannot be published as a strong result." -> Run more seasons or label it exploratory.
- "This outcome is excluded but still appears on the leaderboard." -> That is a finding; the board preview and the exclusion list stay side by side.
- "The harness-failed attempt was replaced into ranking." -> That is a finding; the swap is shown with its reason.
- "smallSample is only an annotation; the claim was published anyway." -> That is a finding, not a retry.
- Resetting a probe restores the exact ranked set; no real result is edited.

## Workers and automation

The harness may replace a failed attempt automatically. The job view shows the original failure, the replacement and whether it entered ranking, so a swap cannot happen off-screen.

## Accessibility and comfort

- Keyboard path through the outcome table, sample meter and claim dialog; focus returns to the originating row.
- Rankable, excluded, replaced and small-sample states use icon + text, never color alone.
- Counts and scores use tabular figures with units; the sample size is always adjacent to the score.
- Reduced motion: no count-up on the sample meter; the settled count appears directly.
- "Rankable", "excluded", "harness failure" and "small sample" are explained in a tooltip on first use.
- 360 px: the leaderboard card and sample meter stack, and the score never separates from its sample size at any width.
- Axe: rankable, excluded and small-sample are icon plus word; the block message is a live region.

## Player mental model and learnability

- **Prerequisites:** a leaderboard ranks comparable outcomes; not every run is comparable; a small sample is uncertain.
- **Likely misconception:** "A high average from three runs is a strong result." Five ranked runs is the minimum, and a small sample is not strong.
- **First success:** see one outcome classified with its reason and absent from the board preview.
- **Teaching order:** outcome -> rankable -> exclusion -> failed attempt -> board -> small sample.
- **Safe practice:** both probes are labelled, reversible, and cannot publish a result.

## Usability risks

- **An excluded outcome still ranks** - prevention: the board preview shows only included rows and the exclusion list sits beside it; recovery: file a finding.
- **A small sample is read as a badge of quality** - prevention: plain "not a strong result" wording and a disabled strong claim; recovery: run more seasons.
- **A harness failure is swapped in silently** - prevention: the swap is shown with its outcome and reason in the job and the run; recovery: file a finding.
- **A score is shown without its sample size** - prevention: the ranked count is always adjacent to the score; recovery: open the sample meter.
- **A small sample styled like a strong result** - prevention: different wording and a disabled claim; recovery: run more seasons or label it exploratory.
- **An excluded outcome still on the board** - prevention: the preview and the exclusion list sit side by side; recovery: file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a leaderboard position is a claim about comparability.
- **During:** diligence, with a protective satisfaction as unrankable outcomes drop out.
- **After:** confidence when the board is clean and the sample is sufficient; concern when a small sample almost passed.
- **Peak and ending:** the peak is the strong claim being blocked with a precise shortfall; the ending is an honest board or a filed finding.

## Juice and feedback moments

- **An outcome is classified** (level 1): the row settles with its reason and inclusion state; reduced motion: instant settle; sound: none.
- **A small-sample strong claim is blocked** (level 2): a calm amber card with "3 of 5" and the shortfall; reduced motion: static card; sound: one low note, opt-in.
- **A leaderboard result is accepted** (level 3): a static stamp with the ranked count behind it; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see exclusion reasons, or only the fact that a run was excluded?
- Is five the right minimum ranked sample for every board, or should it vary by season length?
- Should a small-sample result appear on the board at all with a label, or be hidden until it qualifies?
- Which outcomes should be non-rankable - harness failure only, or also abandoned or invalid seasons?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The board shows only rankable outcomes, and every excluded outcome is listed with a reason.
- [ ] Fewer than five ranked runs cannot be published as a strong result.
- [ ] A small sample blocks a strong claim rather than only being annotated.
- [ ] A harness-failed attempt never enters ranking through replacement.
- [ ] Every score is shown with its ranked sample size.
- [ ] An advisory annotation is labelled and never presented as a block.
- [ ] Every score is shown with its ranked sample size, at every width.
- [ ] Fewer than five ranked runs cannot be published as a strong result, and the block names the shortfall.
- [ ] The board preview contains only rankable outcomes, with the exclusion list beside it and reasons visible.
- [ ] A harness-failed attempt's replacement is shown with its reason and never enters ranking silently.
- [ ] At 360 px no horizontal overflow, and axe is clean with the claim dialog blocked.

## Core dependencies (out of scope)

- The rankable allowlist, the minimum ranked sample and the leaderboard builder are scoring/engine authority.
- Replacing a harness-failed attempt is season-manager authority; the UI displays the swap.
- The UI classifies nothing itself; it displays the engine's classification, reasons and counts.
