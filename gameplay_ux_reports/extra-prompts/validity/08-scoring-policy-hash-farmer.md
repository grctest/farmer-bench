# Scoring policy hash - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/08-scoring-policy-hash-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - `scoringHash` is recorded in provenance and shown as a raw key/value on the run report, and seed-disclosure checks exist in the engine, but there is no scoring-identity card, no haircut-table display, no tamper or disclosure probe, and no gate status for a failed verification or a seed leak.

## What the prompt asks for

- The policy hash, policy version and both haircut tables are visible as bound inputs, not a mystery string.
- The haircuts are already inside the hash; the audit is provenance, not editing a constant.
- The sealed-result fingerprint includes the scoring identity.
- Tampering with a sealed-result field makes verification fail and names the field.
- A version change would alter the sealed identity - shown as a binding, not a knob.
- A public artifact containing a seed is rejected, and the seed is never echoed.
- A verification failure or seed leak reaches the validity gate, not just a thrown error.
- If the hash is cosmetic, say so instead of showing a green seal.
- Guided Farm: Scoring identity card on the Integrity desk, Provenance section in the run report, sealed-result row on the release panel.
- Manual: brief forms to verify a sealed record and check a public artifact.
- AI cockpit: a job detail with the policy hash used, the seal result and the gate status.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Identity card: policy hash, version, both haircut tables | partial | no | partial | The report's provenance list renders `scoringHash` as a raw key/value (`src/_astro/src/components/play/evidence-card.tsx:100-109` via `src/_elysia/app/src/redact.ts:21-40`); the version and the haircut tables are never shown |
| Seal carries the scoring identity | no | no | partial | `portableProvenanceFields` includes `scoringHash` (`src/farmbench/runner/results.ts:669`) and `verifyPortableSeal` exists (`src/farmbench/validity/production-verifiers.ts:130-144`); no surface calls it |
| Verify the sealed result | partial | no | partial | The run summary's "Verify (read-only)" checks manifest, archive and state hash only (`src/_astro/src/islands/RunDetail.tsx:177-199`, `src/_elysia/app/src/protocol.ts:383-390`) - not the provenance fingerprint |
| Tamper probe naming the field | no | no | no | No probe state or sealed-copy concept exists in the UI |
| Version binding shown | no | no | no | `SCORING_POLICY_VERSION` (`src/farmbench/engine/scoring.ts:1141`) is not even in `PROVENANCE_FIELDS` (`redact.ts:21-40`) |
| Seed-disclosure check | no | no | partial | `assertSeedDisclosure` and the strict variant (`src/farmbench/validity/disclosure.ts:78-132`) and V12 (`gates.ts:540-551`) are engine-side; no UI |
| Leak shown as a redacted location | no | no | no | `assertPublicArtifactDisclosesNoSeed` throws only a count (`results.ts:800-803`); there is no location |
| Gate status row (blocking vs error-only) | no | no | no | No release panel; the run report's validity rows omit the disclosure gate (`src/_elysia/app/src/validity-summary.ts:141-147`) |
| "Not recorded - cannot verify" state | no | no | no | No identity view exists |
| Empty state | no | no | no | No sealed-result component can render one |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The only scoring-identity trace in the dashboard is one raw provenance row: `scoringHash` (`redact.ts:21-40`) rendered at `evidence-card.tsx:100-109`. There is no policy version, no haircut table, and no "bound in hash" state.
- `SCORING_POLICY_VERSION` (`scoring.ts:1141`) never leaves the server, because `PROVENANCE_FIELDS` (`redact.ts:21-40`) does not include it - the version binding the prompt wants shown cannot be read even in the JSON view.
- `SCORING_POLICY_HASH` binds the version, `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1084`), `RAW_HAIRCUTS` (`scoring.ts:1116`), the outcome basis and the quality basis (`scoring.ts:1151-1160`), but none of those bound inputs is inspectable in the UI.
- The "Verify (read-only)" button verifies manifest, archive and state hash (`RunDetail.tsx:177-199`), not the sealed record's provenance fingerprint (`verifySealedRunResultRecord`, `results.ts:696-737`) and not the portable seal (`production-verifiers.ts:130-144`); a green "verified" badge can be misread as identity verification.
- The run report validity summary omits the disclosure gate (`validity-summary.ts:141-147`), so `releaseReady` can be true while V12 (`gates.ts:540-551`) was never evaluated - the exact "cosmetic green" the prompt warns about.
- Seed-leak reporting carries no location: `assertPublicArtifactDisclosesNoSeed` throws "public artifact discloses N operator seed(s)" (`results.ts:800-803`), while the prompt requires "[redacted] at <location>".
- There is no public-artifact browser and no disclosure panel; `evaluateDisclosureGate` (`disclosure.ts:177-201`) is CLI-only.
- No tamper or discard affordance exists, so "alter a copy and watch verification fail" cannot be played.
- The Compare view compares NAV and cash series only (`src/_astro/src/islands/CompareScreen.tsx:122`); it shows no policy identity per side.
- The Season recap shows score components but no policy identity or seal state (`src/_astro/src/game/season-recap.ts:165-231`).

## Proposed UX

- **Scoring identity card, Integrity desk:** a read-only card - "Scoring identity · farmbench-scoring-v3" - with the policy hash as a wrapped monospace value and one row per bound input: Policy version, Forced-liquidation haircuts, Holding haircuts, Outcome basis, Quality basis, each marked "bound in hash". No knob and no edit control: the card is provenance, not a settings panel.
- **Sealed-result card:** the run reference, the fingerprint, the policy identity it embeds, and a state chip (verified, failed, not recorded). A "Verify seal" button calls the server; a failure names the altered field and shows both fingerprints.
- **Tamper probe card:** pick one field, show original and altered values side by side on a clearly labelled copy, and state the expectation ("verification must fail"). A "Discard copy" action removes it; the real record is never touched.
- **Seed-disclosure panel:** the artifact checked, the verdict, and - if a seed is found - its location with the value redacted: "[redacted] at line 14". The seed is never echoed, not even in the failure message.
- **Gate row:** "Sealed-result verdict: blocking at release" or "Thrown error only - does not gate", never an ambiguous checkmark.
- **Empty state:** "No sealed result for this run. Finish a season and seal it to inspect its provenance."
- Primary flow: (1) notice the sealed-result card and its state; (2) open the identity and read each bound input; (3) verify the record and see the fingerprint match; (4) tamper one field on a copy and watch verification fail with that field named; (5) probe a public artifact for a seed; (6) read the gate status; (7) discard the copy and file a finding if a leak or a cosmetic hash survived.

## Data and server needs

- Add `ScoringIdentityView { policyHash, policyVersion, boundInputs: { id, label, state: 'bound' | 'not-recorded' }[] }` and `SealedResultView { runRef, fingerprint, identity, state: 'verified' | 'failed' | 'not-recorded', alteredField? }`.
- Add `GET /api/runs/:runRef/sealed-result` beside the report route (`src/_elysia/app/src/routes/runs.ts:551-631`), projecting `SCORING_POLICY_HASH`, the version, the bound-input list, the seal verification result and the gate status. Do not recompute the hash in Elysia.
- Include the policy version in the provenance projection (`redact.ts:21-40`) so the report and the identity card agree.
- Add the disclosure verdict to the run report validity rows (`validity-summary.ts:141-150`) with a redacted location from the seed check; extend the engine's leak error to carry the artifact and path, never the seed.
- The tamper and disclosure probes are server-owned and operate on copies; the sealed record and public artifact are never edited, and a discard restores the exact prior state.
- The gate status must come from the publication decision (`src/farmbench/validity/publish-gate.ts:28-43`), not be inferred from a thrown error.
- A finding is an `InboxEntryView` (`src/_elysia/app/src/protocol.ts:1179-1189`) with the field or probe in primitive details.

## Accessibility

- Keyboard path through the identity card, tamper dialog and disclosure panel; focus returns to the originating row.
- Verified, failed and not-recorded states use icon + text, never colour alone; both fingerprints are written out on failure.
- Hashes use a monospace tabular style and are copyable; long values wrap visually but copy in full.
- Reduced motion: no shake or flash on a failed verification - the state change is immediate and textual.
- "Fingerprint", "policy hash", "haircut" and "seed disclosure" get a first-use tooltip.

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

## Emotional experience and pacing

- **Before:** skepticism - a seal is only as good as what it binds.
- **During:** diligence with an investigative pull as each bound input is checked.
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

## Core dependencies (out of scope)

- The scoring policy hash, its version and the haircut tables are engine authority.
- Sealing, sealed-result verification and public-artifact seed checking are runner authority.
- The validity gate consumes a verification or disclosure failure; the UI displays the status and evidence.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The only scoring-identity trace in the dashboard is one raw provenance row: `scoringHash` (`redact.ts:21-40`) rendered at `evidence-card.tsx:100-109`. There is no policy version, no haircut table, and no "bound in hash" state.
  - `SCORING_POLICY_VERSION` (`scoring.ts:1141`) never leaves the server, because `PROVENANCE_FIELDS` (`redact.ts:21-40`) does not include it - the version binding the prompt wants shown cannot be read even in the JSON view.
  - `SCORING_POLICY_HASH` binds the version, `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1084`), `RAW_HAIRCUTS` (`scoring.ts:1116`), the outcome basis and the quality basis (`scoring.ts:1151-1160`), but none of those bound inputs is inspectable in the UI.
  - The "Verify (read-only)" button verifies manifest, archive and state hash (`RunDetail.tsx:177-199`), not the sealed record's provenance fingerprint (`verifySealedRunResultRecord`, `results.ts:696-737`) and not the portable seal (`production-verifiers.ts:130-144`); a green "verified" badge can be misread as identity verification.
  - The run report validity summary omits the disclosure gate (`validity-summary.ts:141-147`), so `releaseReady` can be true while V12 (`gates.ts:540-551`) was never evaluated - the exact "cosmetic green" the prompt warns about.
  - Seed-leak reporting carries no location: `assertPublicArtifactDisclosesNoSeed` throws "public artifact discloses N operator seed(s)" (`results.ts:800-803`), while the prompt requires "[redacted] at <location>".
  - There is no public-artifact browser and no disclosure panel; `evaluateDisclosureGate` (`disclosure.ts:177-201`) is CLI-only.
  - No tamper or discard affordance exists, so "alter a copy and watch verification fail" cannot be played.
  - The Compare view compares NAV and cash series only (`src/_astro/src/islands/CompareScreen.tsx:122`); it shows no policy identity per side.
  - The Season recap shows score components but no policy identity or seal state (`src/_astro/src/game/season-recap.ts:165-231`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
