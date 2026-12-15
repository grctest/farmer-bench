# Baseline recompute - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/06-baseline-recompute-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run report already shows each committed baseline with its seed digest, supplied NAV and finalHash labelled "Supplied - unverified", and both comparison fields honestly "not recomputed" (`src/_astro/src/components/play/evidence-card.tsx:463-578`), but there is no rerun, no trust probe and no V4 gate linkage: the release panel still lists baseline comparison as "not published" (`src/_astro/src/game/release-evidence.ts:34-40`).

## What the prompt asks for

- Each baseline names the committed seed that defines it.
- Supplied NAV and finalHash are treated as claims to verify, never as authority.
- A seed-1 rerun actually reproduces the baseline run.
- The recomputed finalHash and NAV are each compared to the supplied values - a matching hash alone is not enough.
- A trust probe supplies favourable values with no rerun artifact and expects rejection.
- The release gate refuses an unverified claim and says which field failed.
- Supplied evidence is never silently treated as verified.
- Guided Farm: a Baselines card on the Integrity desk, a Baselines section in the run report, a baseline gate row on the release panel.
- Manual: brief forms for reading a baseline input and triggering a rerun; AI cockpit: a job detail with the seed, supplied claims and recomputed fields.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline names its committed seed | partial | no | no | The run report shows a sha256 seed digest, never the seed (`src/_elysia/app/src/baseline-evidence.ts:44-46`, `:78-80`; `evidence-card.tsx:512-515`); the Integrity desk has no baseline card |
| Supplied values labelled as claims | yes | no | no | Column header "Supplied - unverified" and "supplied - unverified; no rerun artifact backs this value" (`evidence-card.tsx:526-528`; `baseline-evidence.ts:48-49`, `:55-71`) |
| Rerun from the committed seed | no | no | no | The rerun command is displayed as text only (`evidence-card.tsx:484-493`; `baseline-evidence.ts:31-33`); no button or job exists |
| Hash comparison (match/mismatch) | partial | no | no | `BaselineFieldView` supports `match`, `mismatch` and `deltaCents` (`src/_elysia/app/src/protocol.ts:326-339`), but the server always emits `not-recomputed` (`baseline-evidence.ts:51-73`) |
| NAV comparison, independent of hash | partial | no | no | NAV is its own row with a cents unit (`evidence-card.tsx:538-570`), but with no recompute there is no comparison to make |
| Trust probe (favourable values, no artifact) | no | no | no | No probe state exists anywhere in the dashboard |
| Release gate denies an unverified claim | partial | no | no | The section badge says "Fail-closed on unverified claims" (`evidence-card.tsx:471-477`; `baseline-evidence.ts:29`), but the V4 release row is `not-evaluated` and the baseline entry is not published (`release-evidence.ts:34-40`) |
| Advisory gate never shown as passing | yes | no | no | The badge renders "Accepts supplied values - advisory" when `gate !== 'fail-closed'` (`evidence-card.tsx:471-477`) |
| Empty / missing state | yes | no | no | "not recomputed" per field and "No baseline evidence for this run" when rows are empty (`evidence-card.tsx:494-498`; `baseline-evidence.ts:48-49`) |
| Copy a hash or receipt | partial | no | no | Hashes are `select-all` monospace text (`evidence-card.tsx:513-515`, `:554-558`); there is no copy button |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No rerun path: `buildBaselineEvidence` always returns `rerun.state = 'not-reported'` with the reason that the CLI's NAV, hash and verdict are not stored (`baseline-evidence.ts:126-131`), and the UI has no action to start it.
- The comparison is structurally present but never populated: `BaselineFieldView` declares `recomputedNavCents`, `recomputedHash` and `deltaCents` (`protocol.ts:331-337`), and `fieldRows` never sets them (`baseline-evidence.ts:51-73`).
- The V4 gate does not read the baseline evidence: `validitySummaryFor` builds the summary separately from the release rows (`src/_elysia/app/src/routes/runs.ts:135-190`, `:684-704`), and V4 is labelled "Rule and scoring correctness" with verifier "golden fixtures" (`src/_elysia/app/src/validity-summary.ts:79`, `:99`) - not the baseline rerun.
- There is no trust probe and no state for one; the Integrity desk's probes are journal-witness families, not baseline probes (`src/_astro/src/game/integrity-plan.ts:330-371`).
- The baseline card lives only in Run detail > Report (`src/_astro/src/islands/RunDetail.tsx:619`), not on the Integrity desk or beside the release panel (`RunDetail.tsx:592-612`).
- The supplied outcome is projected (`baseline-evidence.ts:81`) but never rendered in the section (`evidence-card.tsx:501-575`).
- No field can be named in a release denial because no baseline verdict reaches the release report; the V4 row shows a generic not-evaluated state (`release-evidence.ts:34-40`; `release-panel.tsx:47-85`).
- The section shows the artifact path `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` as the claim source (`evidence-card.tsx:480-483`), which is a code path rather than a player-meaningful origin.
- The glossary has no entry for "baseline", "finalHash", "NAV" or "supplied claim" (`src/_astro/src/game/glossary.ts`).

## Proposed UX

- **Baselines card on the Integrity desk, Boundaries tab:** "Baselines · 6 committed · 0 verified · 6 not recomputed" with a state chip, the gate chip "Fail-closed on unverified claims", and a "Rerun" primary action. It earns its place because a supplied number is the most trust-sensitive thing on the desk.
- **Baseline list:** one row per baseline - driver name, supplied outcome, and one state badge (verified / mismatch / unverified / not recomputed). The seed is shown as a commitment with a "digest only" label, never as a seed.
- **Comparison table:** field, supplied value, recomputed value, delta and unit - one row each for NAV and finalHash. The supplied cell keeps the "Supplied - unverified" header; the recomputed cell reads "not recomputed" until a rerun artifact exists, never a dash and never zero.
- **Rerun panel:** the committed seed as a commitment, a preview of the fields to be compared, and a confirmation; after the rerun, each number carries "derived from the committed seed", not "read from the record".
- **Trust probe card:** "Favourable NAV and finalHash supplied with no rerun artifact - release must stay blocked", with the result and a "File finding" button if it is accepted. A probe banner offers Remove in one action.
- **Release gate row:** "Baseline gate: fail-closed on unverified claims" or "Baseline gate: accepts supplied values - advisory", linking to the release panel.
- **Empty state:** "No baseline evidence for this run. Rerun the committed seed to verify one."
- Primary flow: (1) the card shows every baseline as unverified; (2) the player opens one and reads the supplied NAV and hash; (3) reruns the committed seed; (4) compares hash and NAV row by row; (5) runs the trust probe and sees release stay blocked; (6) attempts release and reads the denial naming the unverified field; (7) restores and re-runs, or files a finding if the supplied values were ever accepted.

## Data and server needs

- Populate the existing `BaselineFieldView` recomputed fields (`protocol.ts:326-339`) from a persisted rerun artifact, and add `receipt: { seedCommitment, comparedAt, fields }` to `BaselineRowView` (`protocol.ts:341-351`).
- Add an endpoint `POST /api/runs/:runRef/baselines/:baselineId/rerun` (beside `src/_elysia/app/src/routes/runs.ts:684-704`) that runs the committed seed server-side and returns the comparison; never accept a client-supplied recomputed value.
- Feed V4 in `buildReleaseGates` (`validity-summary.ts:545-570`) from the baseline verdict so the release report and the run report agree, and name the failing field in the row detail.
- Add a probe endpoint that injects favourable supplied values with no artifact on a copy, plus a restore that returns the exact prior state.
- Keep the seed one-way: return the digest and scheme only (`baseline-evidence.ts:18`, `:44-46`), as `redact.ts` already does for provenance fields (`src/_elysia/app/src/redact.ts:21-40`).
- Carry a baseline finding through the existing ledger (`integrity-plan.ts:686-780`) or an `InboxEntryView` (`protocol.ts:3256`).
- If the rerun runs as a job, expose the seed commitment, the produced artifact and the compared fields in the job detail (`src/_elysia/app/src/routes/jobs.ts`).

## Accessibility

- Keyboard path: Integrity tab (`office-dialog.tsx:193-196`) -> baseline row -> comparison table -> probe dialog; Escape returns focus to the row.
- Verified, mismatched, unverified and not-recomputed use icon plus text, never colour alone.
- Currency and hashes use tabular figures with units; hashes wrap with `break-all` and stay copyable in full (`evidence-card.tsx:554-558`).
- The comparison table keeps its accessible caption (`evidence-card.tsx:518-520`) and adds header scope for every column.
- Reduced motion: no count-up on recomputed values; the settled number appears directly.
- 360 px: the table becomes two field cards (NAV, finalHash), each stacking supplied, recomputed and delta.

## Player mental model and learnability

- **Prerequisites:** a baseline is a reference run from a committed seed; a supplied value is an input claim; recomputation is an independent check.
- **Likely misconception:** "A matching finalHash means the baseline is verified." NAV must match too, and both need a rerun artifact.
- **First success:** rerun one baseline and see hash and NAV compared in the same table.
- **Teaching order:** seed -> supplied claim -> rerun -> hash check -> NAV check -> trust probe.
- **Safe practice:** the trust probe is labelled, reversible, and cannot publish anything.

## Usability risks

- **Supplied values are accepted as truth** - prevention: an "unverified" state until a rerun exists; recovery: rerun from the committed seed.
- **A hash match is mistaken for a full match** - prevention: each field has its own row and the gate blocks on either; recovery: inspect the NAV row.
- **A favourable number is trusted because it is convenient** - prevention: show its source and the missing artifact beside it; recovery: reject the claim and file the gap.
- **A missing artifact reads as a match** - prevention: a distinct "not recomputed" state; recovery: run the baseline.
- **A disabled Rerun with no reason** - prevention: when the committed seed is unavailable the button says so and links the detail; recovery: file the gap as a finding.

## Emotional experience and pacing

- **Before:** skepticism - the supplied number is a claim wearing a number's clothes.
- **During:** diligence with a satisfying tension as the rerun lands and the fields line up - or do not.
- **After:** confidence when both fields match; sharp concern when a favourable claim was about to pass.
- **Peak and ending:** the peak is the trust probe bouncing; the ending is a verified baseline or a filed finding.

## Juice and feedback moments

- **A field matches** (level 1): the row settles with both values; reduced motion: instant settle; sound: none.
- **Mismatch or trust probe rejected** (level 2): a calm amber card with the field and both values; reduced motion: static card; sound: one low note, opt-in.
- **Baseline verified at release** (level 1 on the release panel, level 3 only as a Guided Farm milestone): a static stamp beside the gate row - evidence surfaces stay at ledger level (`theories/juice-theory.md:284`); reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see baseline evidence, or only operators and researchers?
- Are both finalHash and NAV required, or is one field sufficient for some baselines?
- What happens when the committed seed is lost - is the baseline permanently unverified?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Supplied NAV and finalHash are labelled as claims beside the recomputed values, each in its own row with a unit.
- [ ] A mismatched hash or NAV blocks release and names the field.
- [ ] Supplied values without a rerun artifact are rejected as unverified.
- [ ] A matching hash with a mismatched NAV is still shown as blocked, with the NAV row highlighted.
- [ ] No rerun artifact reads "not recomputed", never "matches".
- [ ] A gate that accepts supplied values is labelled advisory and never shown as passing.
- [ ] The trust probe's rejection is visible in place, and removing it restores the prior state.
- [ ] At 360 px no horizontal overflow, and axe is clean with the probe dialog open.

## Core dependencies (out of scope)

- Baseline definitions, committed seeds and the recomputed-baseline gate are validity authority (`src/farmbench/validity/baselines.ts`).
- The baseline rerun and supplied-input parsing are engine authority; the UI displays their results.
- The release workflow consumes the gate verdict; the UI shows it and its reasons.
