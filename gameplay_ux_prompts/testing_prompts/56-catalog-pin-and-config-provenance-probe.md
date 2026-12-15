# Catalog-pin and configuration-provenance probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/56-catalog-pin-and-config-provenance-probe.md`. Focus: the Guided Farm run-setup and compare views where a student tries to swap the catalog mid-season or hide a configuration change and meets the pin.

## Player fantasy

You are the farmer-scientist who wants two seasons to be "the same run" even though you changed the seed catalog halfway and flipped a ruleset flag. The fantasy is *a run is a sealed experiment*: the catalog hash is pinned at creation, a mid-season swap is refused, every behaviour-affecting flag is written into the manifest, and two differently configured runs never share one leaderboard row.

## Goals

- **Pin at creation:** `createRun` records the catalog hash and refuses a mismatched hash at open.
- **No hot swap:** replacing the catalog file mid-season cannot silently reprice the live run.
- **Config in provenance:** every behaviour-affecting flag (ruleset, cell size, fairness knob, observability profile) is reflected in the manifest or forces a separate comparison row.
- **Publication gate:** two differently configured runs cannot land on the same ranked board.
- **Replay uses the pin:** replay reads the pinned catalog, not whatever is on disk later.
- **Learning goal:** the student can explain why "same seed" is not "same run".

## Where it appears

- **Guided Farm:** the **Run setup** card with a catalog pin seal, a configuration list, and a "swap catalog" control that can be pointed at a different file mid-season. The Compare view shows two runs with their pins and a "same board?" verdict. The Integrity desk shows the manifest entry and the restore check.
- **Manual:** the create-run and replay tools with the catalog path and configuration flags as inputs.
- **AI cockpit:** the job view shows the pin recorded at creation, the mismatch at open, and the configuration fields that forced a separate row.

## Core loop

1. **Notice** the pin seal and the configuration list on an active run.
2. **Choose** a mid-season catalog swap or a flag change.
3. **Confirm** the attempt; the preview shows the pinned hash and the file's current hash.
4. **Read** the result: refused at open, or a forced separate comparison row.
5. **Replay** the run; if it reads the swapped file instead of the pin, the divergence is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Create a run | Run setup | seed, catalog | Catalog hash pinned in the manifest |
| Swap the catalog mid-season | Run setup | catalog file | Refused when the hash differs |
| Change a ruleset flag | Configuration list | ruleset | Manifest records it; separate board |
| Change cell size | Configuration list | cell size | Manifest records it; separate board |
| Change a fairness knob | Configuration list | knob | Manifest records it; separate board |
| Change observability | Configuration list | profile | Manifest records it; separate board |
| Compare two runs | Compare view | run A, run B | Same board or forced separate rows |
| Replay a run | Replay view | run id | Reads the pinned catalog |
| Pick the catalog to swap in | Swap dialog | file picker with the pinned catalog listed first and marked | Both hashes shown before the attempt |
| Edit a configuration flag | Configuration list | flag-specific control (select for ruleset, bounded number for cell size, slider for fairness) with its board key beside it | The manifest preview updates |

## Screens and panels

- **Pin seal:** the catalog name, hash, creation tick and a verified or mismatched badge.
- **Configuration list:** each behaviour-affecting flag with its value, whether it is in the manifest, and its board key.
- **Swap dialog:** the pinned hash, the candidate hash, and the refusal reason when they differ.
- **Compare drawer:** two runs with their pins and flags side by side, and a "can rank together?" answer.
- **Manifest entry:** the recorded configuration and the restore check on reopen.
- **Empty state:** "No run open. Create one to pin its catalog."

## Feedback and consequences

- **Before commitment:** the swap dialog shows both hashes and warns that a mismatch will be refused.
- **After commitment:** "refused: catalog hash differs from the pin" or "configuration changed: this run now compares on a separate row".
- **Warnings:** a run whose pin has not been verified since restore is amber.
- **Never hide:** a flag that is missing from the manifest, a shared board with different pins, or a replay that read the disk file.
- **The deal before commitment, per flag:** changing a flag previews its board key and the fact that the run will move to a separate row, so the move is never a surprise after save.
- **Receipt in place:** a refused swap keeps a receipt with both hashes aligned, the pin's creation tick, the reason and an "Open the pinned catalog" action; a config change keeps "moved to its own row" with the old and new board key.

## Progression and unlocks

- **New player:** one run with a pin seal and no swap control.
- **Mid game:** the configuration list and the compare drawer unlock.
- **Later:** the mid-season swap, restore verification and replay, where the student must prove the pin, not the disk, is what replay used.

## Failure and recovery

- "This catalog does not match the run's pin. Open the pinned catalog or start a new run." -> swap dialog.
- "This flag is behaviour-affecting, so the run moves to its own comparison row." -> compare drawer.
- "Two runs with different pins cannot share a ranked board." -> publication view.
- "Replay read a catalog that is not the pinned one." -> replay detail.
- "The manifest is missing a configuration field, so provenance is incomplete." -> manifest entry.
- Every refusal keeps the run open and the pin visible with the next valid action.

## Workers and automation

Automation that creates or replays runs uses the same pin and the same configuration list. The job view shows the pin it recorded and whether it tried to reuse a board it should not, so an automated run cannot quietly borrow another run's standing.

## Accessibility and comfort

- The pin state is a seal icon + word ("pinned", "mismatch") + color, and hashes are monospaced with a copy control.
- The configuration list is a real table with row headers and readable flag names.
- The compare drawer is keyboard navigable and the board verdict is announced as text.
- Reduced motion: the mismatch badge appears without a shake; sound is opt-in.
- **Keyboard path:** Run setup -> swap control -> swap dialog -> refusal receipt -> configuration list -> compare drawer; Escape closes the dialog without changing the pin and focus returns to the swap control.
- **Small screen and names:** at 360 px the pin seal and the two hashes stack instead of sitting side by side, the configuration table does not overflow, the "same board?" verdict is announced as text, and axe stays serious/critical clean with the swap dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a run has a seed and that prices come from a catalog.
- **Likely misconception:** "same seed means same run". The correction is the configuration list and the board verdict.
- **First success:** attempting a mid-season swap and getting a clean refusal that shows both hashes.
- **Teaching order:** pin at creation -> no hot swap -> config in provenance -> board separation -> replay uses the pin.
- **Safe practice:** a scratch run where the swap is harmless and the pinned catalog is untouched.

## Usability risks

- **A swapped catalog silently reprices the run** - prevention: the pin is checked at every open and the swap is refused; recovery: the mismatch dialog links to the pinned file.
- **A flag change hides in a shared board** - prevention: every behaviour-affecting flag has a board key; recovery: the compare drawer shows the difference.
- **Trust risk - replay looks reproducible but used the disk file** - prevention: replay shows the catalog hash it read beside the pin; recovery: the divergence is reported.
- **A pin seal is read as decoration** - prevention: the seal states "pinned at creation" and its hash; recovery: the manifest entry.
- **A disabled swap control with no visible reason** - prevention: the control stays enabled and the dialog explains the mismatch; if disabled, the pin's state is written under it; recovery: the pinned file.
- **A missing flag value is read as the default** - prevention: an absent flag shows "not recorded in the manifest", never the default; recovery: the manifest entry.

## Emotional experience and pacing

- **Before:** confidence that the run is what it says.
- **During:** a small shock at the refused swap, then understanding.
- **After:** trust in the pin; concern if a board ever mixes configurations.
- **Peak and ending:** the peak is the refusal showing two different hashes; the ending is a compare view where every difference has its own row. Remove the feeling that the game is being pedantic - the pin is why the leaderboard means anything.

## Juice and feedback moments

- **Pin seals** (level 1): the seal closes with the hash and creation tick; reduced motion: seal appears; sound: none.
- **Swap refused** (level 2): the dialog settles on the mismatch with both hashes aligned; reduced motion: static mismatch; sound: one low click, opt-in.
- **Silent repin - a finding** (level 3): the run row is held amber with the old and new hash until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Which configuration flags must force a separate board, and which may share one with a label?
- Should a student ever be allowed to swap a catalog in a practice run without a refusal?
- How much of the pin machinery belongs in the first-run experience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] `createRun` records the catalog hash and refuses a mismatched hash at open.
- [ ] A mid-season catalog swap cannot silently reprice the live run.
- [ ] Every behaviour-affecting flag appears in the manifest or forces a separate row.
- [ ] Two differently configured runs cannot share one ranked board.
- [ ] Replay reads the pinned catalog rather than the current disk file.
- [ ] The swap dialog shows both hashes and the refusal rule before the attempt, and the refusal receipt stays in the dialog.
- [ ] Every behaviour-affecting flag shows its value, its board key and whether it is in the manifest; a missing one is "not recorded", not a default.
- [ ] The compare drawer answers "can rank together?" in words and never puts two pins on one board.
- [ ] Replay shows the catalog hash it read beside the pin.
- [ ] At 360 px the pin seal and hashes do not overflow, and a test asserts a mid-season swap is refused.

## Core dependencies (out of scope)

- Catalog loading and hash computation are engine authority; the UI displays the pin and the mismatch.
- Manifest verification and archive comparison are persistence and validity authority.
- Rankability and publication gates decide board membership; the UI reports the verdict.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
