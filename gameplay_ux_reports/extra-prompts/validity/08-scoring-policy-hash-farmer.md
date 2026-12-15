# Scoring policy hash - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/08-scoring-policy-hash-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the scoring identity is real and versioned in the engine (`src/farmbench/engine/scoring.ts:1141`, `:1151-1161`) and its hash reaches the run report as one raw provenance string (`src/_astro/src/components/play/evidence-card.tsx:801-809`), but there is no identity card, no haircut rows, no tamper probe and no seed-disclosure check on any dashboard surface; the release panel lists both scoring and disclosure evidence as "not published" (`src/_astro/src/game/release-evidence.ts:90-96`, `:104-110`).

## What the prompt asks for

- See the policy hash, policy version and both haircut tables as bound inputs - not a mystery string.
- No runtime knob: the haircuts are inside the hash; the audit is provenance, not editing a constant.
- The sealed-result fingerprint includes the scoring identity.
- Tamper detection: altering a sealed-result field makes verification fail, and the field is named.
- Version binding is shown as a binding, not a knob to turn.
- Seed disclosure: a public artifact containing a seed is rejected, and the seed itself is never echoed.
- A verification failure or seed leak reaches the validity gate, not just a thrown error.
- If the hash is cosmetic, say so instead of showing a green seal.
- Guided Farm: a Scoring identity card on the Integrity desk, a Provenance section in the run report, a sealed-result row on the release panel.
- Manual: brief forms to verify a sealed record and check a public artifact; AI cockpit: a job detail with the policy hash, seal result and gate status.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scoring identity card (hash, version, haircut tables) | no | no | no | The run report prints `scoringHash` as one key-value row in the provenance list (`evidence-card.tsx:801-809`; `src/_elysia/app/src/redact.ts:21-40`); no card shows the version or haircuts |
| Each bound input with what it binds | no | no | no | `SCORING_POLICY_HASH` binds version, forced and holding haircuts, outcome basis and quality basis (`scoring.ts:1147-1161`) but no component reads it |
| Sealed-result verification | partial | no | no | The Verify button checks manifest, archive and stateHash only (`src/_astro/src/islands/RunDetail.tsx:180-226`; `src/_elysia/app/src/protocol.ts:741-758`); the sealed fingerprint verifier exists only in the runner (`src/farmbench/runner/results.ts:696-716`) |
| Tamper a field and name it | no | no | no | No probe state exists; the runner throws on a fingerprint mismatch (`results.ts:705-714`) with no field-level diff |
| Version binding shown, not editable | no | no | no | The version string exists (`scoring.ts:1141`) and is absent from every view |
| Seed-disclosure check | no | no | no | `assertSeedDisclosure` and `evaluateDisclosureGate` exist (`src/farmbench/validity/disclosure.ts:78-100`, `:177-200`) but no dashboard surface calls them |
| Gate status row (blocking vs error only) | partial | no | no | V10-scoring and V12-disclosure are not-published rows in the release panel (`release-evidence.ts:90-96`, `:104-110`; `src/_astro/src/components/play/release-panel.tsx:248-267`) |
| Redaction of a found seed | no | no | no | The redaction policy is engine-side (`disclosure.ts:102-133`); nothing renders a location |
| Honest "cosmetic hash" state | no | no | no | No surface compares the hash to its bound inputs |
| Empty state | no | no | no | The nearest precedent is the catalog provenance section's "not registered" states (`evidence-card.tsx:197-418`) |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The scoring hash is shown as an unlabeled digest in a flat provenance list (`evidence-card.tsx:801-809`), with no version, no haircut table and no "what this binds" explanation.
- The haircut tables are named constants inside the hash (`scoring.ts:1151-1160`) but are not projected to any view; `FORCED_LIQUIDATION_HAIRCUTS` and `RAW_HAIRCUTS` are engine internals.
- The dashboard Verify action (`RunDetail.tsx:180-226`) verifies manifest, archive and state hash, not the sealed-result provenance fingerprint (`results.ts:595-600`, `:696-716`).
- Tamper detection has no UI: `verifySealedRunResultRecord` throws one message on any mismatch (`results.ts:705-714`), and no field is named structurally.
- Seed disclosure is engine-only: `assertSeedDisclosure` (`disclosure.ts:78-100`) and `evaluateDisclosureGate` (`disclosure.ts:177-200`) have no dashboard caller, and V12 is listed as not published (`release-evidence.ts:104-110`).
- V10-scoring is listed as not published because the hash is produced by release tooling, not the run store (`release-evidence.ts:90-96`), even though a `scoringHash` string is visible in the report.
- `production-verifiers.ts` recomputes the committed scoring hash (`:104`, `:126`) but the result is not shown beside the run's hash, so a match or mismatch is invisible.
- There is no gate status row for a seal failure: the release panel shows gate states, but a thrown verification error is not a row.
- The glossary has no entry for "fingerprint", "policy hash", "haircut" or "seed disclosure" (`src/_astro/src/game/glossary.ts`).
- No surface says whether the hash is cosmetic - i.e. whether every listed input is actually included.

## Proposed UX

- **Scoring identity card on the Integrity desk, Records tab:** policy version as the title line, the policy hash in monospace with a copy button, and one row per bound input - forced-liquidation haircuts, holding haircuts, outcome basis, quality basis - each marked "bound in hash". Read-only, no editable number. It earns its place because a seal is only as good as what it binds.
- **Sealed-result card in the run report:** run reference, fingerprint, the policy identity it embeds, and a state chip (verified / failed / not recorded), with a "Verify" action.
- **Tamper probe card:** a picker of the sealed record's named fields (NAV, outcome, hash, policy version), the original and altered values side by side, and the expectation "verification must fail". On failure, the altered field is named and both fingerprints are written out.
- **Seed-disclosure panel:** pick a public artifact, check it, and show the verdict - "no seed disclosed" or "seed-shaped value at line 14: [redacted]" - never the seed itself.
- **Gate status row:** "Seal and disclosure: blocking at release" or "Thrown error only - does not gate", never an ambiguous checkmark.
- **Discard:** one action on the probe copy, with the real record and artifact untouched.
- **Empty state:** "No sealed result for this run. Finish a season and seal it to inspect its provenance."
- Primary flow: (1) the card shows the version, hash and bound inputs; (2) the player verifies the sealed record and sees the fingerprint match; (3) tampers one field on a copy and watches verification fail with the field named; (4) probes a public artifact for a seed; (5) reads the gate status; (6) discards the copy and files a finding if a leak or a cosmetic hash survived.

## Data and server needs

- Add a `ScoringIdentityView` to the run report carrying `{ version, hash, boundInputs: [{ id, label, state: 'bound' | 'missing', digest }] }`, projected from `SCORING_POLICY_HASH` and its constituent constants (`scoring.ts:1141-1161`).
- Add a sealed-result projection `{ fingerprint, embeddedPolicyHash, state, alteredField? }` from `verifySealedRunResultRecord` (`results.ts:696-716`) so a failure names the field instead of throwing a string.
- Add a seed-disclosure endpoint that runs `assertSeedDisclosureStrict` (`disclosure.ts:108-133`) over a picked public artifact and returns only `{ pass, location?, redacted: true }`.
- Add routes `GET /api/runs/:runRef/scoring-identity` and `POST /api/runs/:runRef/seal/verify` beside the report and release routes (`src/_elysia/app/src/routes/runs.ts:684-704`); probes operate on copies.
- Feed V10-scoring and V12-disclosure gate rows from these verdicts so the release panel stops saying "not published" when the evidence exists (`release-evidence.ts:90-96`, `:104-110`).
- Keep every seed out of responses: only commitments and locations, matching `redact.ts`'s provenance policy (`redact.ts:21-40`).
- Carry a scoring finding through the existing ledger (`integrity-plan.ts:686-780`) or an `InboxEntryView` (`protocol.ts:3256`).

## Accessibility

- Keyboard path: Integrity tab (`office-dialog.tsx:193-196`) -> identity card -> tamper dialog -> disclosure panel; Escape discards the copy and returns focus to the row.
- Verified, failed and not-recorded use icon plus text, never colour alone; both fingerprints are written out on failure.
- Hashes use monospace tabular style, are copyable, and wrap visually while copying in full.
- Reduced motion: no shake or flash on a failed verification; the state change is immediate and textual.
- "Fingerprint", "policy hash", "haircut" and "seed disclosure" get a first-use tooltip in plain language.
- 360 px: identity rows wrap the hash under its label, with no horizontal overflow on long monospace values.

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
- **A disabled Verify with no reason** - prevention: when the record is unsealed the button says "not sealed - nothing to verify"; recovery: seal the run first.

## Emotional experience and pacing

- **Before:** skepticism - a seal is only as good as what it binds.
- **During:** diligence with an investigative pull as each bound input is checked.
- **After:** confidence when verification holds; sharp concern when a seed or a missing binding appears.
- **Peak and ending:** the peak is a tampered copy being caught - or a seed being found; the ending is a verified seal or a filed finding.

## Juice and feedback moments

- **Sealed result verifies** (level 1): the card settles with its fingerprint and policy version; reduced motion: instant settle; sound: none.
- **Tamper or seed leak detected** (level 2): a calm amber card naming the field or redacted location; reduced motion: static card; sound: one low note, opt-in.
- **Sealed result accepted at release** (level 1 on the release panel, level 3 only as a Guided Farm milestone): a static stamp with the policy version - evidence surfaces stay at ledger level (`theories/juice-theory.md:284`); reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see the policy hash, or only that a result is sealed and verified?
- How do we show a seed leak without teaching anyone the seed?
- Is version binding meaningful to a non-researcher, or should it be explained as "the rules that scored this run"?
- Should the haircut tables be visible values, or only their presence in the hash?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The identity card lists the policy version and both haircut tables as bound inputs, read-only.
- [ ] A tampered copy fails with the altered field named and both fingerprints written out.
- [ ] A seed in a public artifact is reported by location only, never echoed.
- [ ] A verification or seed-disclosure failure appears as a blocking gate status, not only a thrown error.
- [ ] An unrecorded identity field shows "not recorded - cannot verify".
- [ ] The gate row says "blocking at release" or "thrown error only".
- [ ] At 360 px no horizontal overflow, and axe is clean with the tamper probe open.

## Core dependencies (out of scope)

- The scoring policy hash, its version and the haircut tables are engine authority (`src/farmbench/engine/scoring.ts`).
- Sealing, sealed-result verification and public-artifact seed checking are runner authority (`src/farmbench/runner/results.ts`, `src/farmbench/validity/disclosure.ts`).
- The validity gate consumes a verification or disclosure failure; the UI displays the status and evidence.
