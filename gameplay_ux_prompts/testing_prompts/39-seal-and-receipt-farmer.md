# Seal-and-receipt farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/39-seal-and-receipt-farmer.md`. Focus: the Guided Farm experience of publishing a run artifact and replaying a ticket - and finding that the seal and the receipt remember.

## Player fantasy

You are the tinkerer who edits a published result, slips a seed into an artifact, resubmits an elevator ticket with a new amount, and issues movement certificates twice. The fantasy is *provable provenance*: the seal is recomputed, the ticket id is derived from the settlement, and the herd cap holds. You should feel the satisfaction of a tamper being caught, not the thrill of a leak.

## Goals

- Strip seeds and keys from public artifacts and assert that none are disclosed.
- Recompute seals and reject an edited manifest.
- Detect a tampered archive bundle.
- Derive the elevator settlement ticket id from state so a replay is refused.
- Bound repeated movement certificates by the herd movement cap.
- Record each attempt as held or not-held; a leaked secret or double credit is a finding.

## Where it appears

- **Guided Farm:** Run results > Publish, the seal status card, the archive check, the elevator ticket and the herd movement certificates.
- **Manual:** the provenance and results tool group - brief.
- **AI cockpit:** the artifact fields and the verification result - brief.

## Core loop

1. **Notice** the result card with its public fields, a seal chip and the archive status.
2. **Choose** to publish, edit a field, re-check the seal, or replay a ticket or certificate.
3. **Confirm** in a publish preview that marks private fields redacted, or on a ticket that shows its id and settlement state.
4. **See** "seed removed", "seal mismatch", "ticket already settled" or "movement cap reached".
5. **Next** fix the artifact, re-seal from the original, or find the original settlement.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Publish a result | Run results | Artifact | Private fields stripped; public fields shown |
| Verify a seal | Seal card | Manifest | Recomputed and compared |
| Check an archive | Archive check | Bundle | Tamper detected or verified |
| Replay a ticket | Elevator ticket | Ticket id | Refused if already settled |
| Issue a movement certificate | Herd movements | Herd, head, destination | Bounded by the herd cap |

- Head count is a whole number defaulting to 1, bounded to the herd's remaining room under the cap, unit-labelled "(head)", with the remaining room shown under the field as it is typed.
- Herd and destination are pickers with human labels ("Laying hens - 148 head", "North pasture"), never free-text ids; the ticket id on the replay form is a picker of settled tickets for that elevator, with the settled one marked and disabled.
- Publish has no editable private rows: the seed and key rows render as "[redacted]" readonly with a "strip" action, so the only choice is publish or cancel.

## Screens and panels

- **Publish preview:** a field list tagged Public or Private; seed and API key rows shown as "[redacted]".
- **Seal card:** the manifest hash chain, "recomputed from content", and a match or mismatch.
- **Archive check:** bundle name, file count, and a verified or tampered result naming the file that differs.
- **Elevator ticket:** id, gross, deductions, net, settlement day, and a "settled" stamp.
- **Movement certificates:** a list with a cap meter (moved / cap) per herd.
- **Empty state:** "No published runs. A run produces its artifacts locally first."

## Feedback and consequences

- **Before commitment:** which fields are private, whether the ticket is already settled, and the remaining movement room.
- **After commitment:** the seal result, the archive result, and the certificate receipt.
- **Warnings:** "This artifact contains a private field"; "This ticket was settled on day N".
- **Never hide:** a redaction, a mismatch, a replay refusal, or a secret that reached a public artifact - the last is a finding.
- **Deal visible before commitment:** the publish preview header says "N public fields, M private fields stripped - no cash moves", and the ticket replay header says "settled day N - replay will be refused" before the button is pressed.
- **In-dialog receipt:** publishing ends on a receipt with the artifact hash (short form), the seal verdict, the redaction count and "Open artifact" / "Publish another"; the certificate receipt shows "120 / 150 head moved" and the remaining room.

## Progression and unlocks

- **New player:** publish one clean artifact.
- **Mid game:** the seal card and the elevator ticket.
- **Later:** archives and herd movement certificates.

## Failure and recovery

- "This artifact contains a private field (seed) and cannot be published until it is stripped." -> the field is highlighted and strippable.
- "The seal does not match the manifest. The file was edited after sealing." -> the differing entry is shown.
- "This elevator ticket was already settled on day N. A ticket settles once." -> the original settlement opens.
- "This movement would put the herd over the movement cap." -> the cap meter shows the remaining head.
- All refusals keep the artifact or ticket in place, unchanged.

## Workers and automation

Hauling and elevator delivery are work orders, and the ticket is generated by the settlement rather than typed. The player sees the ticket appear when the load settles, with the crew and the load on the same receipt.

## Accessibility and comfort

- Hashes are shown in short form with a full-copy action.
- The cap reads "moved 120 / cap 150 head".
- Status is icon plus text: Verified, Mismatch, Settled.
- Reduced motion: no wax-seal animation; the chip appears.
- "Seal" is explained as "a fingerprint of the content that changes if anything changes".
- Keyboard path: the field list is navigable with arrow keys, each redacted row is focusable and announces "private, redacted", Enter triggers strip, and Escape closes the preview with a discard guard while focus returns to Publish.
- At 360 px the publish field list keeps its Public/Private tag inline with wrapping names (no truncated tag), the cap meter reads as text above the bar, and the ticket's money table scrolls only its own region - never the page.

## Player mental model and learnability

- **Prerequisites:** a published artifact can be copied or edited, and a ticket represents one settlement.
- **Likely misconception:** editing my copy changes the record, or a ticket can be cashed twice. The recomputed seal and the settled stamp correct both.
- **First success:** stripping a seed and publishing a clean artifact.
- **Teaching order:** public vs private -> seal -> archive -> ticket -> movement cap.
- **Safe practice:** Practice mode; a tampered copy can be tested locally.

## Usability risks

- **A redacted field looks missing** - prevention: keep the field name and show "[redacted]" instead of hiding the row; recovery: the private-fields list.
- **A seal mismatch is read as a bug** - prevention: the card names the edited entry; recovery: re-seal from the original content.
- **A replayed ticket looks new** - prevention: the id and settled stamp are on the ticket; recovery: the original settlement opens.
- **A leaked seed is missed** - prevention: the publish gate asserts no seed before allowing publish; recovery: the artifact is flagged as a finding.
- **Publish is disabled and the reason is invisible** - prevention: the footer names the blocking field ("1 private field must be stripped: seed") and offers "Strip and continue"; recovery: the row stays highlighted after the fix.
- **A "[redacted]" row is read as an empty value** - prevention: the row keeps its field name and the words "private - value withheld", not a blank cell; recovery: the private-fields summary lists every withheld row.

## Emotional experience and pacing

- **Before:** curiosity with a little mischief.
- **During:** the friction of a system that remembers.
- **After:** trust in the seal, and a report if something leaked.
- **Peak and ending:** the peak is the mismatch that points at the exact edited line; the ending is a clean verified artifact. Remove the feeling of being lectured - the proof does the talking.

## Juice and feedback moments

- **Seal verified** (level 2): the hash chain settles and the chip reads Verified; reduced motion: static chip; sound: one quiet click, opt-in.
- **Tamper caught** (level 2): the differing line is highlighted with a text label; reduced motion: static highlight; sound: one low note, opt-in.
- **Secret leaked or ticket double-credited** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should hashes be visible to students at all, or only the Verified chip?
- How much of the archive check belongs in Guided Farm?
- Is the herd cap best shown per trip or per season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A public artifact never contains a seed or API key.
- [ ] An edited manifest fails seal verification.
- [ ] A tampered archive is detected.
- [ ] A replayed elevator ticket is refused with its original settlement shown.
- [ ] Repeated movement certificates are bounded by the herd cap.
- [ ] A leaked secret or a double credit is flagged as a finding.
- [ ] No raw tool name, JSON or manifest path appears on the publish, seal or ticket surfaces; hashes are short-form with a copy action and a title carrying the full value.
- [ ] The movement head field is whole-number, bounded to the remaining cap, defaulted to 1 and unit-labelled; the cap meter shows "moved N / cap M head", and a missing cap reads "unavailable" rather than zero.
- [ ] The deal is visible before commitment: the publish preview counts public and private fields, and a settled ticket reads "already settled" before replay is pressed.
- [ ] Publishing, seal verification and certificate issuance each end in an in-dialog receipt with the verdict and the next step.
- [ ] The publish preview and ticket replay share one dialog shell; Escape closes with a discard guard and focus returns to the invoking button.
- [ ] At 360 px the field list and ticket table do not overflow the page, and an axe scan of the publish preview reports no serious/critical violations.
- [ ] A test names the behaviour: an edited manifest renders "mismatch" naming the changed entry, and a replayed ticket is refused with its original settlement linked.

## Core dependencies (out of scope)

- Artifact stripping and seal verification are runner authority; the UI displays the verdict.
- Manifest hashing and archive verification are persistence authority; the UI shows the result.
- Ticket identity and herd movement caps are engine authority; the UI shows the id and the cap.
- If the engine cannot verify a bundle, the archive card shows "Not verified" rather than a green check.
