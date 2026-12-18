# Baseline recompute - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/06-baseline-recompute-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the strongest of the validity batch.** The server projects a committed-baseline claim beside its honest recompute state: supplied NAV and finalHash are labelled claims, seeds appear only as one-way digests, no rerun artifact yields `not-recomputed` for both fields rather than a match or zero, and the gate is labelled "Fail-closed on unverified claims" (`src/_elysia/app/src/baseline-evidence.ts:29-43`, `:52-74`, `:118-135`). The dashboard renders all of that in `BaselineSection` — supplied vs recomputed table, per-field state, claim source, digests, rerun command and empty state (`src/_astro/src/components/play/evidence-card.tsx:467-587`). What remains absent is the *action and probe*: no Rerun button, no trust probe with favorable values and no artifact, no mismatch blocked at release, and the gate label in the ladder is V4 "Rule and scoring correctness" / V11 "Nightly harness and baseline" rather than a baseline-recompute row (`src/_elysia/app/src/validity-summary.ts:82-90`, `src/_astro/src/game/release-evidence.ts:36-41`). The claim source is also printed as a raw source path on the player surface (`evidence-card.tsx:488-491`) — a disclosure, but not a plain-name label.

## What the prompt asks for

- **Know the seed:** each baseline names the committed seed that defines it.
- **Treat supplied values as claims:** NAV and finalHash are inputs to verify, never authority.
- **Reproduce the run:** a seed-1 rerun actually reproduces the baseline run.
- **Check hash and NAV:** both are compared; a matching hash alone is not enough.
- **Trust probe:** favorable NAV/finalHash with no rerun artifact is rejected, not accepted.
- **Fail closed:** release refuses an unverified claim and says which field failed.
- **Know what is authoritative:** supplied evidence is never silently treated as verified.
- **Surfaces:** Integrity desk Baselines card, run-report Baselines section, baseline gate row; brief Manual/AI views.
- **Controls:** baseline picker showing its committed seed, Rerun as the one primary action, separate labelled trust probe, read-only comparison table.
- **Feedback:** mismatch names field and both values; "hash matches but NAV does not" stays blocked; no artifact shows "not recomputed"; receipt keeps the in-place comparison.
- **Accessibility:** icon+text states, tabular currency and hashes, copyable hashes, reduced motion, first-use explainers, 360 px field cards.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline card with committed seed | partial | partial | no | `BaselineSection` with seed digest and claim source (`evidence-card.tsx:467-500`); `BaselineRowView.seedDigest` (`baseline-evidence.ts:76-98`) |
| Supplied NAV/hash labelled as claims | yes | partial | no | "Supplied — unverified" column header and detail string (`evidence-card.tsx:530-543`, `baseline-evidence.ts:49-74`) |
| Recomputed value beside supplied | partial | partial | no | Table renders recomputed column, but every value is "not recomputed" (`evidence-card.tsx:445-460`, `:565-566`) |
| Distinct "not recomputed" state | yes | partial | no | `not-recomputed` state and badge (`baseline-evidence.ts:60-72`, `evidence-card.tsx:428-443`) |
| Seed never echoed | partial | partial | no | Seed digest with `sha256-hex-v1` scheme (`baseline-evidence.ts:19`, `:45-47`); no probe ever echoes one |
| Fail-closed gate label | partial | partial | no | "Fail-closed on unverified claims" badge (`evidence-card.tsx:479-485`, `baseline-evidence.ts:30`) |
| Rerun action | no | no | no | CLI only: `bun run validity:gates -- --baseline committed` (`baseline-evidence.ts:33-34`, `:127-132`) |
| Trust probe with no artifact | no | no | no | No probe control; probe families are gameplay actions (`integrity-plan.ts:334-376`) |
| Hash-match-but-NAV-mismatch highlighted | no | no | no | No recomputed values exist to compare (`baseline-evidence.ts:127-132`) |
| Baseline gate row on release panel | partial | partial | no | V4/V11 rows exist but not-evaluated (`validity-summary.ts:82-90`, `:547-572`); baselines listed as not published (`release-evidence.ts:36-41`) |
| Copyable full hash | partial | partial | no | `select-all break-all font-mono` on suppliedHash/seedDigest (`evidence-card.tsx:521-523`, `:562-566`); Lens library has a real Copy button (`lens-library.tsx:55-71`) |
| Empty state | yes | partial | no | "No baseline evidence for this run. Rerun the committed seed to verify one." (`evidence-card.tsx:502-507`) |
| Finding attached to run | no | no | no | Findings cover NAV/cash/ids (`integrity-plan.ts:647-...`), not unverified baselines |

## Gaps

- **No rerun or probe in the dashboard.** The recompute is a CLI operation whose output is not persisted (`baseline-evidence.ts:33-34`, `:127-132`); the "trust probe bouncing a favorable claim" cannot be experienced.
- **Every comparison is structurally unverified.** `baselineState` can only return `verified` if rows are verified, but `baselineRows()` always produces `not-recomputed` (`baseline-evidence.ts:100-135`), so the section can never show a match or a mismatch. Honest, but inert.
- **Hash-vs-NAV emphasis absent.** The prompt's "matching hash with mismatched NAV is still blocked" has no current surface because no field is ever recomputed.
- **Gate row is not a baseline gate.** V4 is "Rule and scoring correctness" and V11 is "Nightly harness and baseline" (`validity-summary.ts:82-90`); the not-published entry maps baselines to V4 (`release-evidence.ts:36-41`), and all gates are not-evaluated (`runs.ts:727`).
- **Raw source path on a player surface.** "Claim source: src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT" (`evidence-card.tsx:488-491`) is a disclosure but not a plain-name label; it should be paired with "committed baseline rules" and moved into a disclosure.
- **Copy is indirect.** Hashes use `select-all` text rather than an explicit Copy control (`evidence-card.tsx:521-523`); `lens-library.tsx:32-35`, `:55-71` already has `groupedHash` + Copy that should be reused.
- **No glossary terms.** Baseline, finalHash, NAV and supplied claim are undefined; the glossary defines gameplay terms (`glossary.ts:979-1002`).

## Proposed UX

- **Keep the existing `BaselineSection`; add the missing actions.** Add a Rerun button labelled "Rerun committed seed" that calls the server endpoint and replaces the "not reported" rerun line with a receipt; the button is disabled with "committed seed unavailable" if no seed digest exists (`evidence-card.tsx:493-501`).
- **Comparison table stays read-only** but gains a per-field state that can become `match` or `mismatch` after a rerun, with both values written out and the NAV row highlighted when it alone disagrees (`evidence-card.tsx:525-580`).
- **Trust probe:** a separate, labelled control — "Test: favorable NAV and hash, no rerun artifact" — with "release must stay blocked" beside it. It runs on a copy; the rejection is visible in place, and Remove restores the exact prior state. A favorable claim accepted without a rerun is a finding.
- **Release hand-off:** add a baseline gate row (or rename V4's label) and show "Fail-closed on unverified claims" versus "Accepts supplied values — advisory" beside it; a mismatch names the field and blocks Publish visibly (`release-panel.tsx:154-175`).
- **Receipt in place:** keep "seed 1 — NAV 48,300 (supplied 52,000) — finalHash 4c1e… (match)" in the card with the gate status; reuse `groupedHash` + Copy (`lens-library.tsx:32-35`, `:55-71`) and replace the raw claim-source path with a plain name plus a disclosure containing the path.
- **Primary flow:** open Baselines → read supplied claims → Rerun → compare hash and NAV → run trust probe → attempt release → read denial or filed finding → Remove probe.

## Data and server needs

- Expose a rerun endpoint that accepts a baseline picker (never a typed id), recomputes NAV and finalHash from the committed seed, and returns a persisted artifact reference plus both compared fields. Today no artifact is stored (`baseline-evidence.ts:127-132`).
- Extend `BaselineFieldView` with recomputed values and a real `match`/`mismatch` state; currently `fieldRows` always sets `not-recomputed` (`baseline-evidence.ts:52-74`).
- Expose a practice-scoped trust probe returning "rejected as unverified" and a restore action; attach an unverified-acceptance finding through the existing ledger (`integrity-plan.ts:647-...`).
- Attach the release report to the run so the baseline gate can pass/fail (`runs.ts:727`, `validity-summary.ts:579-613`) and give it an honest label (`validity-summary.ts:77-91`).
- Privacy: the seed is already a one-way digest (`baseline-evidence.ts:19`, `:45-47`); ensure a rerun receipt never echoes the raw seed.

## Accessibility

- Keyboard path through baseline card, comparison table, Rerun, probe dialog and gate link; focus returns to the originating row.
- Verified, mismatch, unverified and not-recomputed are icon + text, never colour alone; both values are written in a mismatch.
- Currency and hashes use tabular figures; hashes use grouped display and a real Copy button (`lens-library.tsx:32-35`, `:55-71`).
- Reduced motion: no count-up on recomputed values; the settled number appears directly.
- First-use tooltips and glossary entries for baseline, finalHash, NAV and supplied claim; replace the raw claim-source path with a plain name.
- 360 px: comparison table becomes two field cards (NAV, finalHash) stacking supplied, recomputed and delta; axe clean with the probe dialog open; 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a baseline is a reference run from a committed seed; a supplied value is an input claim; recomputation is an independent check.
- **Likely misconception:** "A matching finalHash means the baseline is verified." NAV must match too, and both need a rerun artifact.
- **First success:** rerun one baseline and see hash and NAV compared in the same table.
- **Teaching order:** seed → supplied claim → rerun → hash check → NAV check → trust probe.
- **Safe practice:** the trust probe is labelled, reversible and cannot publish anything.

## Usability risks

- **Supplied values accepted as truth** — prevention: "supplied — unverified" until a rerun exists; recovery: rerun from the committed seed.
- **A hash match mistaken for a full match** — prevention: NAV has its own row and the gate blocks on either; recovery: inspect the NAV row.
- **A favorable number trusted for convenience** — prevention: show its source and missing artifact beside it; recovery: reject the claim and file the gap.
- **A missing artifact reads as a match** — prevention: distinct "not recomputed" state; recovery: run the baseline.
- **Disabled Rerun with no reason** — prevention: "no committed seed — see baseline detail"; recovery: file the gap as a finding.
- **Raw source path read as a player label** — prevention: plain name plus disclosure; recovery: the disclosure keeps the exact path for operators.

## Emotional experience and pacing

- **Before:** skepticism — the supplied number is a claim wearing a number's clothes.
- **During:** a satisfying tension as the rerun lands and fields line up — or do not.
- **After:** confidence when both fields match; sharp concern when a favorable claim was about to pass.
- **Peak and ending:** the trust probe bouncing; the ending is a verified baseline or a filed finding. Evidence stays level 0–1; the release seal is a level-2 milestone at most.

## Juice and feedback moments

- **A field matches** (level 1): the row settles with both values; reduced motion: instant; sound: none.
- **Mismatch or trust probe rejected** (level 2): a calm amber card with field and both values; reduced motion: static; sound: one low note, opt-in.
- **Baseline verified at release** (level 2, milestone stamp): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see baseline evidence, or only operators and researchers?
- Are both finalHash and NAV required, or is one sufficient for some baselines?
- What happens when the committed seed is lost — is the baseline permanently unverified?
- Should a supplied value ever be accepted for convenience, and what warning would that need?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Supplied NAV and finalHash are labelled as claims beside recomputed values.
- [ ] A mismatched hash or NAV blocks release and names the field.
- [ ] Supplied values without a rerun artifact are rejected as unverified.
- [ ] No rerun artifact reads "not recomputed", never "matches".
- [ ] A gate accepting supplied values is labelled advisory and never shown as passing.
- [ ] A hash match with mismatched NAV is still blocked, with the NAV row highlighted.
- [ ] The trust probe's rejection is visible in place and removal restores prior state.
- [ ] The claim source uses a plain name, with the raw path only in a disclosure.
- [ ] At 360 px no horizontal overflow, and axe is clean with the probe dialog open.

## Core dependencies (out of scope)

- Baseline definitions, committed seeds and the recomputed-baseline gate are validity authority (`baseline-evidence.ts:10`, `src/farmbench/validity/baselines.ts`).
- The baseline rerun and supplied-input parsing are engine/CLI authority; the UI displays their results (`baseline-evidence.ts:33-34`).
- The release workflow consumes the gate verdict; the UI shows it and its reasons (`validity-summary.ts:579-613`).
- A seed that cannot be recovered cannot be verified by the UI; it is a finding, not a UI repair.
