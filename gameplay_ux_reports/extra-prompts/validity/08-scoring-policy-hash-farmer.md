# Scoring-policy hash - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/08-scoring-policy-hash-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine binds scoring identity into `SCORING_POLICY_HASH` — version, forced and holding haircut tables, outcome→basis rule and quality basis (`src/farmbench/engine/scoring.ts:1111-1132`) — and that hash reaches the run record as `scoringHash`. Re-audit finding that the old report missed: the server's redaction layer explicitly includes `scoringHash` in `PROVENANCE_FIELDS` (`src/_elysia/app/src/redact.ts:26-41`, `:137-155`), and `EvidenceCard` renders provenance generically as labelled key/value rows (`src/_astro/src/components/play/evidence-card.tsx:815-823`), so an opaque "Scoring Hash" row is visible today. The seed is also already handled honestly: disclosure is "recorded (digest only — the seed itself is never shown)" (`validity-summary.ts:385-407`, `runs.ts:190`). What is absent is the *identity story*: no version, no bound-input list, no tamper probe or verification, no seed-disclosure check on a public artifact, and no blocking gate status. The release ladder still calls the policy hash and haircut table "not published" (`src/_astro/src/game/release-evidence.ts:92-97`).

## What the prompt asks for

- **See the identity:** policy hash, version and both haircut tables as bound inputs, not a mystery string.
- **No runtime knob:** haircuts are already inside the hash; the audit is provenance, not editing a constant.
- **Seal carries identity:** the sealed-result fingerprint includes the scoring identity.
- **Tamper detection:** altering a sealed field makes verification fail and names the field.
- **Version binding:** a version change alters the sealed identity, shown as a binding.
- **Seed disclosure:** a public artifact containing a seed is rejected, and the seed is never echoed.
- **Blocking status:** verification failure or seed leak reaches the validity gate, not just a thrown error.
- **Honest evidence:** if the hash is cosmetic, say so instead of showing a green seal.
- **Surfaces:** Integrity desk Scoring identity card, run-report Provenance section, sealed-result row on release panel; brief Manual/AI views.
- **Controls:** read-only identity card, tamper probe picking from named fields, seed-disclosure probe from an artifact picker, one-action Discard.
- **Feedback:** failure names altered field and both fingerprints; a found seed is "[redacted] at <location>"; receipt keeps "verified — policy v4 — fingerprint 4c1e…".
- **Accessibility:** monospace tabular hashes, copy in full, wrap visually, Escape discards probe with focus return, reduced motion.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy hash visible | partial | partial | no | `scoringHash` in provenance projection (`redact.ts:29`, `:137-155`) rendered as "Scoring Hash" (`evidence-card.tsx:815-823`) |
| Policy version visible | no | no | no | `SCORING_POLICY_VERSION` is engine-only (`scoring.ts:1111`); no UI field |
| Both haircut tables as bound inputs | no | no | no | Engine binds them (`scoring.ts:1122-1126`); UI lists neither |
| Scoring identity card | no | no | no | Listed as not published (`release-evidence.ts:92-97`) |
| Fingerprint includes identity | partial | no | no | `scoringHash` is bound in the engine (`scoring.ts:1122`) and shown opaque in provenance |
| Verification / tamper probe | no | no | no | No verify or probe control; probe families are gameplay actions (`integrity-plan.ts:334-376`) |
| Seed never echoed | partial | partial | no | Disclosure row says "digest only — the seed itself is never shown" (`validity-summary.ts:404`); no artifact probe exists |
| Public-artifact seed check | no | no | no | "Seed-disclosure commitment, prompt parity and their release callers" are not published (`release-evidence.ts:106-111`) |
| Blocking gate status | partial | partial | no | Generic publishable badge and V10/V12 rows (`release-panel.tsx:154-175`, `validity-summary.ts:87-90`) |
| Copyable grouped hash | partial | partial | no | Lens library has `groupedHash` + Copy (`lens-library.tsx:32-35`, `:55-71`); provenance row is plain `break-all` text (`evidence-card.tsx:817-822`) |
| Honest unrecorded field | partial | partial | no | "not reported"/"not published" patterns exist (`release-panel.tsx:124-134`) |
| Cosmetic-hash disclosure | no | no | no | No surface says whether the hash is binding |
| Finding on verification failure | no | no | no | Findings cover NAV/cash/ids (`integrity-plan.ts:647-...`) |

## Gaps

- **The hash is opaque.** The provenance row shows a value with no version, no bound-input list and no explanation of what it binds (`evidence-card.tsx:815-823`, `scoring.ts:1111-1132`).
- **No identity card or verification.** No UI reads the sealed-result fingerprint or lets a player tamper a copy; both are release-tooling concerns (`release-evidence.ts:92-97`).
- **No version binding story.** A version change alters the engine hash (`scoring.ts:1118-1122`) but the dashboard has no field to show it.
- **No seed-disclosure probe.** The dashboard already avoids echoing seeds (`validity-summary.ts:385-407`) but never checks a public artifact for one and never redacts a location.
- **Gate status is generic.** `publishable`/`not publishable` (`release-panel.tsx:154-159`) does not say "blocking at release" versus "thrown error only".
- **V10/V12 cannot be decided.** No release report is passed at `runs.ts:727`; the relevant gates are not-evaluated (`validity-summary.ts:547-572`, `release-panel.tsx:37`).
- **Copy is not first-class.** Provenance uses `break-all` text, not the existing `groupedHash` + Copy helper (`lens-library.tsx:32-35`, `:55-71`).
- **No glossary terms.** Fingerprint, policy hash, haircut and seed disclosure are undefined; the glossary defines gameplay terms (`glossary.ts:979-1002`).

## Proposed UX

- **Scoring identity card in the Integrity desk:** lead with plain language — "the rules that scored this run" — then show version, grouped policy hash with Copy (reuse `lens-library.tsx:32-35`, `:55-71`), and one row per bound input: forced haircut table, holding haircut table, outcome→basis rule, quality basis, each labelled "bound in hash". Read-only: no editable number appears.
- **Sealed-result card:** run reference, fingerprint, embedded policy identity and state `verified / failed / not recorded`, linked from the existing provenance row so the opaque value becomes a doorway.
- **Tamper probe:** a labelled control that picks from the sealed record's named fields, shows original and altered values side by side and states "verification must fail". It runs on a copy; failure names the altered field and writes out both fingerprints. Discard is one action with Escape and focus return.
- **Seed-disclosure panel:** takes a public artifact from a picker, reports "no seed disclosed" or "[redacted] at <location>" — the seed itself is never rendered, matching the current honesty rule (`validity-summary.ts:404`).
- **Gate status row:** "blocking at release" or "thrown error only — does not gate", beside the sealed-result state; a thrown error never reads as a pass.
- **Receipt in place:** "sealed result verified — policy v3 — fingerprint 4c1e…" stays in the card; a failure keeps the field name and both fingerprints.
- **Primary flow:** open Scoring identity → inspect bound inputs → Verify sealed result → tamper a copy → read named failure → probe a public artifact → read redacted location → Discard → read gate status or file finding.

## Data and server needs

- Project a `ScoringIdentityView` from `SCORING_POLICY_VERSION` and the bound inputs in `SCORING_POLICY_HASH` (`scoring.ts:1111-1132`); the UI must display the engine's binding, never reconstruct it.
- Expose sealed-result verification and a practice-scoped tamper probe returning the altered field and both fingerprints; add a Discard action.
- Expose a seed-disclosure check for public artifacts that returns a redacted location only; never return or log the seed.
- Attach the release report so the sealed-result gate can pass/fail (`runs.ts:727`, `validity-summary.ts:579-613`) and publish whether the failure blocks or only throws.
- Keep using `provenanceView` redaction (`redact.ts:26-41`, `:137-155`) and link the existing "Scoring Hash" row to the new card.
- Attach findings to the run through the existing ledger (`integrity-plan.ts:647-...`).

## Accessibility

- Keyboard path through identity card, tamper dialog and disclosure panel; Escape discards the copy and returns focus to the originating row.
- Verified, failed and not-recorded states are icon + text; both fingerprints are written out on failure.
- Hashes use monospace tabular figures with `groupedHash` and a real Copy button (`lens-library.tsx:32-35`, `:55-71`); long values wrap without truncation.
- Reduced motion: no shake or flash on failed verification; the state change is immediate and textual.
- First-use tooltips and glossary entries for fingerprint, policy hash, haircut and seed disclosure.
- 360 px: identity rows wrap the hash under its label with no horizontal overflow; axe clean with the tamper probe open; 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a sealed result is fingerprinted; the fingerprint should include the scoring rules; public artifacts are seen by other people.
- **Likelihood misconception:** "The hash is just a checksum of the output." It binds version and both haircut tables, and a public artifact must never carry the seed.
- **First success:** tamper one field on a copy and watch verification fail with that field named.
- **Teaching order:** identity → seal → verify → tamper → seed disclosure → gate.
- **Safe practice:** probes operate on copies; nothing sealed or public is changed.

## Usability risks

- **A cosmetic hash omits a haircut table** — prevention: identity card lists every bound input with its state; recovery: file a finding.
- **A seed leak is displayed by echoing the seed** — prevention: only "[redacted] at <location>" is rendered; recovery: regenerate the artifact.
- **A thrown error is mistaken for a gate** — prevention: explicit gate status row; recovery: file a finding.
- **A probe tampers with the real record** — prevention: labelled probe on a copy; recovery: Discard.
- **Disabled Verify with no reason** — prevention: "not sealed — nothing to verify" on the button; recovery: seal the run first.
- **An opaque hash row invites a wrong inference** — prevention: link "Scoring Hash" to the identity card; recovery: the card states what is and is not bound.

## Emotional experience and pacing

- **Before:** skepticism — a seal is only as good as what it binds.
- **During:** investigative pull as each bound input is checked.
- **After:** confidence when verification holds; sharp concern when a seed or missing binding appears.
- **Peak and ending:** a tampered copy caught, or a seed found by location only; the ending is a verified seal or a filed finding. Evidence stays level 0–1.

## Juice and feedback moments

- **Sealed result verifies** (level 1): the card settles with fingerprint and policy version; reduced motion: instant; sound: none.
- **Tamper or seed leak detected** (level 2): a calm amber card naming field or redacted location; reduced motion: static; sound: one low note, opt-in.
- **Sealed result accepted at release** (level 2, milestone stamp): a static stamp with the policy version; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see the policy hash, or only that a result is sealed and verified?
- How do we show a seed leak without teaching anyone the seed?
- Is version binding meaningful to a non-researcher, or should it read as "the rules that scored this run"?
- Should the haircut tables be visible values, or only their presence in the hash?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The identity card shows policy version and both haircut tables as bound inputs, read-only.
- [ ] A tampered sealed result fails verification and names the altered field with both fingerprints.
- [ ] A public artifact containing a seed is rejected by location only; the seed is never echoed.
- [ ] A verification or disclosure failure appears as a blocking gate status, not only a thrown error.
- [ ] An unrecorded identity field shows "not recorded — cannot verify".
- [ ] The existing "Scoring Hash" provenance row links to the identity card.
- [ ] Hashes are grouped for display, copy in full and wrap without truncation.
- [ ] At 360 px no horizontal overflow, and axe is clean with the tamper probe open.

## Core dependencies (out of scope)

- The scoring policy hash, version and haircut tables are engine authority (`scoring.ts:1111-1132`).
- Sealing, sealed-result verification and public-artifact seed checking are runner authority; the UI displays the verdict.
- The validity gate consumes a verification or disclosure failure; the UI shows the status and evidence (`validity-summary.ts:579-613`).
- Whether a leak check blocks publication is server/CLI wiring, not a UI toggle.
