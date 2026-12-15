# Scoring policy hash - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/08-scoring-policy-hash-farmer.md`. Focus: the Guided Farm / evidence experience of seeing scoring identity bound into a sealed result and confirming no public artifact leaks a seed.

## Player fantasy

You are the document examiner. A sealed result is only trustworthy if its fingerprint carries the scoring rules that produced it - the policy version and both liquidation haircut tables - and no public artifact should ever leak the seed that would let someone replay the season. You get to tamper with a copy and try to smuggle a seed into a public file.

## Goals

- **See the identity:** the policy hash, the policy version and both haircut tables as bound inputs - not a mystery string.
- **No runtime knob:** the haircuts are already inside the hash; the audit is provenance, not editing a constant.
- **Seal carries identity:** the sealed-result fingerprint includes the scoring identity.
- **Tamper detection:** altering a sealed-result field makes verification fail, and the field is named.
- **Version binding:** a version change would alter the sealed identity - shown as a binding, not as a knob to turn.
- **Seed disclosure:** a public artifact containing a seed is rejected, and the seed itself is never echoed.
- **Blocking status:** a verification failure or seed leak reaches the validity gate, not just a thrown error.
- **Honest evidence:** if the hash is cosmetic, say so instead of showing a green seal.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Scoring identity card, the run report's Provenance section, and the sealed-result row on the release panel.
- **Manual:** the validity forms for verifying a sealed record and checking a public artifact - brief.
- **AI cockpit:** the job detail showing the policy hash used, the seal result and the gate status - brief.

## Core loop

1. **Notice** the sealed-result card: the policy version, the verification state and any gate warning.
2. **Open** the identity and read each bound input: hash, version, haircut tables.
3. **Verify** the sealed record and see the fingerprint match.
4. **Tamper** one field on a labelled copy and watch verification fail with that field named.
5. **Probe** disclosure: check a public artifact for a seed.
6. **Read** the gate status: blocking, or only a thrown error.
7. **Restore** the copy and file a finding if a leak or a cosmetic hash survived.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open scoring identity | Integrity > Scoring identity | Run | Policy hash, version, bound haircut tables |
| Inspect a bound input | Identity card | Hash, version, haircut table | Value, what it binds and where it is consumed |
| Verify sealed result | Sealed result > Verify | Sealed record | Verified, or failed with the altered field |
| Tamper a field | Sealed result > Probe (labelled test) | Field, new value | A tampered copy; verification must fail |
| Probe seed disclosure | Public artifact > Probe (labelled test) | Artifact | No seed disclosed, or the redacted location of one |
| Read gate status | Release panel | - | Blocking validity status, or "error only" |
| Discard the probe | Probe banner > Discard | - | The copy is gone; the real record is untouched |
| File a finding | Scoring identity > File finding | Field or probe | A finding attached to the run |

- **Control notes:** the tamper probe picks from the sealed record's named fields rather than free text; the seed-disclosure check takes a public artifact from a picker; Discard is one action on the copy.
- **Bounds and defaults:** the identity card is read-only - hash, version and each haircut table with "bound in hash" - and no editable number appears on this surface.

## Screens and panels

- **Scoring identity card:** policy hash, policy version, and one row per haircut table with "bound in hash" - read-only, no knob.
- **Sealed-result card:** run reference, fingerprint, the policy identity it embeds, and state (verified / failed / not recorded).
- **Tamper probe card:** choose a field, show the original and altered values side by side, and state the expectation ("verification must fail").
- **Seed-disclosure panel:** the artifact checked, the verdict, and - if a seed is found - its location with the value redacted, never the seed itself.
- **Gate status row:** "Blocking at release" or "Thrown error only - does not gate", never an ambiguous checkmark.
- **Empty state:** "No sealed result for this run. Finish a season and seal it to inspect its provenance."

## Feedback and consequences

- **Before commitment:** the identity card lists exactly which inputs are bound before any verification runs; probes are marked as tests.
- **After commitment:** a verification failure names the altered field and both fingerprints; a seed leak names the location, redacted.
- **Never echo a seed:** even in the failure message, a seed is shown only as "[redacted] at <location>".
- **Honest unavailable:** an identity field that is not recorded shows "not recorded - cannot verify" rather than a default.
- **Never hide:** a hash that omits a haircut table, a seed in a public artifact, or a failure that only throws.
- **Deal before commitment:** the tamper card shows the original and altered values side by side before Verify runs, and the seed probe states that a found seed will be redacted.
- **Receipt in place:** verification keeps "sealed result verified - policy v4 - fingerprint 4c1e..." or the failure naming the altered field with both fingerprints, in the card.

## Progression and unlocks

- **New player:** sees "sealed result: verified / unverified" on their run.
- **Mid game:** the scoring identity card unlocks after the first sealed season.
- **Later:** the tamper and seed-disclosure probes unlock with the finding workflow.
- **Expert:** two sealed results can be compared by policy identity and fingerprint.

## Failure and recovery

- "Sealed result failed verification: the NAV field was altered." -> Discard the copy and verify the original; if it fails, reject the result.
- "Public artifact contains a seed at line 14." -> Redact and regenerate the artifact; never paste the seed into a note or chat.
- "The policy hash does not include the liquidation haircut table." -> That is a finding; the identity card shows the missing input.
- "Verification failed as a thrown error with no gate status." -> That is a finding; the release panel stays "error only".
- Probes run on copies; the sealed record and the public artifact are never edited.

## Workers and automation

Sealing may run as a job. The job view shows the policy hash it used and the verification result, so an automated seal cannot hide a different scoring identity.

## Accessibility and comfort

- Keyboard path through the identity card, tamper dialog and disclosure panel; focus returns to the originating row.
- Verified, failed and not-recorded states use icon + text, never color alone; both fingerprints are written out on failure.
- Hashes use a monospace tabular style and are copyable; long values wrap visually but copy in full.
- Reduced motion: no shake or flash on a failed verification; the state change is immediate and textual.
- "Fingerprint", "policy hash", "haircut" and "seed disclosure" are explained in a tooltip on first use.
- 360 px: identity rows wrap the hash under its label, with no horizontal overflow on long monospace values.
- Axe: verified and failed are icon plus word; the tamper dialog is labelled and Escape discards the copy with focus returning to the row.

## Player mental model and learnability

- **Prerequisites:** a sealed result is fingerprinted; the fingerprint should include the scoring rules; public artifacts are seen by other people.
- **Likely misconception:** "The hash is just a checksum of the output." It must bind the scoring identity - the version and both haircut tables - and a public artifact must never carry the seed.
- **First success:** tamper one field on a copy and watch verification fail with that field named.
- **Teaching order:** identity -> seal -> verify -> tamper -> seed disclosure -> gate.
- **Safe practice:** both probes work on copies; nothing public or sealed is changed.

## Usability risks

- **A cosmetic hash omits a haircut table** - prevention: the identity card lists every bound input with its state; recovery: file a finding.
- **A seed leak is displayed by echoing the seed** - prevention: always redact and show only the location; recovery: regenerate the public artifact.
- **A thrown error is mistaken for a gate** - prevention: a gate status row that says "error only"; recovery: file a finding.
- **A probe tampers with the real record** - prevention: probes are labelled and always operate on a copy; recovery: discard the copy.
- **A seed echoed in the failure message** - prevention: only "[redacted] at <location>" is rendered; recovery: regenerate the artifact.
- **A disabled Verify with no reason** - prevention: when the record is unsealed the button says "not sealed - nothing to verify"; recovery: seal the run first.

## Emotional experience and pacing

- **Before:** skepticism - a seal is only as good as what it binds.
- **During:** diligence, with an investigative pull as each bound input is checked.
- **After:** confidence when verification holds; sharp concern when a seed or a missing binding appears.
- **Peak and ending:** the peak is a tampered copy being caught - or a seed being found; the ending is a verified seal or a filed finding.

## Juice and feedback moments

- **Sealed result verifies** (level 1): the card settles with its fingerprint and policy version; reduced motion: instant settle; sound: none.
- **Tamper or seed leak detected** (level 2): a calm amber card naming the field or redacted location; reduced motion: static card; sound: one low note, opt-in.
- **Sealed result accepted at release** (level 3): a static stamp with the policy version; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see the policy hash, or only that a result is sealed and verified?
- How do we show a seed leak without teaching anyone the seed?
- Is version binding meaningful to a non-researcher, or should it be explained as "the rules that scored this run"?
- Should the haircut tables be visible values, or only their presence in the hash?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The identity card shows the policy hash, the version and both haircut tables as bound inputs.
- [ ] A tampered sealed result fails verification and the altered field is named.
- [ ] A public artifact containing a seed is rejected, and the seed is never echoed.
- [ ] A verification or seed-disclosure failure appears as a blocking gate status, not only a thrown error.
- [ ] An unrecorded identity field shows "not recorded - cannot verify".
- [ ] The identity card lists the policy version and both haircut tables as bound inputs, read-only.
- [ ] A tampered copy fails with the altered field named and both fingerprints written out.
- [ ] A seed in a public artifact is reported by location only, never echoed.
- [ ] The gate row says "blocking at release" or "thrown error only".
- [ ] At 360 px no horizontal overflow, and axe is clean with the tamper probe open.

## Core dependencies (out of scope)

- The scoring policy hash, its version and the haircut tables are engine authority.
- Sealing, sealed-result verification and public-artifact seed checking are runner authority.
- The validity gate consumes a verification or disclosure failure; the UI displays the status and evidence.
