# Canonical replay farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/10-canonical-replay-farmer.md`. Focus: the Guided Farm / evidence-view experience of canonical hashes, sealed manifests and replay frames staying bit-identical.

## Player fantasy

You are the operator who wants a run to be reproducible like a recipe: same seed, same actions, same bytes. If two runs disagree, you want the first frame where they diverge - not a vague "different". And you want to know that a matching hash is not the same thing as a valid farm.

## Goals

- **Show the hash:** the canonical state hash before and after an action, with one value, not several.
- **One source:** the facade hash is the canonical hash, not a second opinion.
- **Replay exactly:** frames reproduce the run, and the first divergence is named.
- **Verify the manifest:** the sealed artifact is checked against the recorded hash.
- **Re-run and compare:** the same seed twice, byte for byte.
- **Separate validity:** a hash-valid but domain-invalid state is flagged as its own thing.

## Where it appears

- **Guided Farm / evidence view:** the Runs page's Replay view, the Integrity desk's Canonical Hash card, the manifest card, and the re-run compare.
- **Manual:** the read-only hash and manifest tables - brief.
- **AI cockpit:** the job view's tool rows with hash before and after - brief.

## Core loop

1. **Notice** the hash chip: "State hash 9f3a... - canonical".
2. **Choose** an action and watch the hash change once, with no intermediate values.
3. **Confirm** a replay after the preview: frames to read and the expected end hash.
4. **See** the replay stamp: "142 frames reproduced; manifest verified" or "first divergence at frame 87".
5. **Plan** next: re-run the seed and compare, or export the manifest.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open Replay | Runs > Replay | Run | Timeline with frames and hashes |
| Inspect the hash | Hash chip | - | Canonical value and its source |
| Verify manifest | Manifest card > Verify | - | Verified or failed with both hashes |
| Re-run the seed | Runs > Re-run | Seed | A second run to compare |
| Compare frames | Replay > Compare | Two runs | First divergence or full match |
| Probe domain validity | Integrity desk > Validity probe (labelled test) | State | Hash match and invariant result shown separately |
| Export evidence | Manifest card > Export | Run | Hash, frames and verification record |
| Replay a range | Replay > Range | From and to frame (bounded to the timeline, default the full run) | Frames in range with the expected end hash |

## Screens and panels

- **Hash chip:** value, "canonical" badge, and a copy button.
- **Replay timeline:** frame index, action, hash, and match or mismatch against the reference.
- **Manifest card:** sealed hash, recorded hash, verified or failed, and the run reference.
- **Re-run compare:** side A, side B, and the first divergence with both hashes.
- **Domain gap card:** "Hash matches" and "Invariant failed" on two separate lines.
- **Empty state:** "No replay yet. Finish a run to build its timeline."

## Feedback and consequences

- **Before commitment:** "Replay will read 142 frames and end at hash 9f3a."
- **After commitment:** "142 frames matched; manifest verified."
- **Warnings:** "Hash matches but the state failed a domain check." is an amber gap card, never a pass.
- **Never hide:** a divergence, an unverified manifest, or a validity gap.
- **Deal before commitment:** the replay preview names the frame count, the expected end hash and that nothing is written, before Start is enabled.
- **Receipt:** the replay result stays: "142 of 142 frames reproduced - end hash 9f3a - manifest verified", with links to the first and last frame, until dismissed.

## Progression and unlocks

- **New player:** the hash chip after the first action.
- **Mid game:** the replay timeline after the first season.
- **Later:** manifest verification, re-run compare and the validity probe.

## Failure and recovery

- "Replay diverged at frame 87: expected hash A, got B." -> open frame 87.
- "Manifest verification failed: the recorded hash does not match the sealed artifact." -> that is a finding.
- "Domain validity is unavailable for this state." -> shown as "unavailable", never "valid".
- The run is kept; nothing is overwritten by a failed comparison.

## Workers and automation

None directly. A replay is a read-only reconstruction, and every frame is attributed to its action.

## Accessibility and comfort

- Hashes are monospace, grouped and copyable; the short form is shown first.
- The frame table is keyboard navigable; a divergent frame is reachable from its index.
- Match, mismatch and unavailable are icon + word, never colour alone.
- Reduced motion: the timeline does not auto-scroll; sound is opt-in.
- Plain words - "same result" - before "bit-identical".
- Keyboard path: the timeline is a grid; up and down move between frames, Enter opens a frame's action and hash, Escape closes it and returns focus to the frame index.
- 360 px: hashes wrap in grouped chunks without horizontal scroll; Copy and Verify are 44 px targets whose accessible names include the short hash.

## Player mental model and learnability

- **Prerequisites:** the student knows the same seed and the same actions should produce the same run.
- **Likely misconception:** a matching hash means the state is valid. The domain gap card separates the two checks.
- **First success:** a replay that ends on the same hash as the run.
- **Teaching order:** hash -> replay -> manifest -> re-run -> domain gap.
- **Safe practice:** replay and compare are read-only; the validity probe runs on a practice state.

## Usability risks

- **A matching hash is read as valid** - prevention: a separate validity row; recovery: the gap card.
- **A frame mismatch is read as a different run** - prevention: both hashes and the frame index shown; recovery: open the frame.
- **A manifest is trusted without verification** - prevention: the verify action and its result; recovery: re-verify.
- **Trust risk:** a "verified" badge with no verifier - prevention: recorded and computed hashes shown together; recovery: report the mismatch.
- **A truncated hash is mistaken for another run's** - prevention: the short form is labelled and the full hash is one focus away; recovery: open the manifest card with both values.
- **A missing frame hash reads as a match** - prevention: "unavailable" in the cell, never blank or a match mark; recovery: the export keeps the frame with its gap named.

## Emotional experience and pacing

- **Before:** expectant - a run should be repeatable.
- **During:** forensic attention as frames pass.
- **After:** settled on a clean match, or focused on the first divergence.
- **Peak and ending:** the peak is the first divergence or the clean end hash; the ending is a verified manifest.

## Juice and feedback moments

- **Hash matches** (level 1): the chip settles on one value; reduced motion: instant; sound: none.
- **Divergence found** (level 2): the frame row holds with both hashes; reduced motion: static; sound: one low note, opt-in.
- **Manifest verified** (level 3): the seal stamps the run reference; reduced motion: static seal; sound: quiet completion, opt-in.

## Open questions

- How many frames before the timeline needs a summary layer?
- Should students see hashes at all, or only "matches" and "differs"?
- What is the right wording for hash-valid but domain-invalid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The hash shown before and after an action is the canonical hash.
- [ ] A replay reproduces every frame or names the first divergence.
- [ ] Manifest verification compares the sealed artifact with the recorded hash.
- [ ] A hash-valid but domain-invalid state is flagged separately.
- [ ] An unavailable check says "unavailable", never "verified".
- [ ] The hash chip shows one canonical value with its source, and the replay never shows intermediate hashes for one action.
- [ ] The first divergence is named by frame index with both hashes, and one click opens that frame.
- [ ] The manifest card shows the sealed and recorded hashes together before any "verified" word.
- [ ] The domain gap card keeps "Hash matches" and "Invariant failed" on separate lines, never merged into a pass.
- [ ] A test would fail if the facade hash and the canonical hash disagreed.

## Core dependencies (out of scope)

- Canonical hashing, the replay timeline and manifest verification are engine authority; the UI displays hashes and verdicts.
- Domain validity is engine-owned; the gap card shows its result without re-running the invariants.
- If a hash or frame is not published, the view keeps an honest unavailable state.
