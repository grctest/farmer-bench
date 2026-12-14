# Determinism and ruleset-equivalence auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the evidence side already shows a run's manifest hash, a replay frame hash, a read-only verify, a section-level frame diff, a validity gate card and a seed-commitment note in Compare, and the engine enforces canonical ordering and a fixed system set, but there is no stream table, no seed-set panel, no ruleset refusal in Compare, no first-diverging-field diff with both values, no verifier ids on gate rows, and no divergence log, so the auditor can see hashes but cannot yet trace a green light to the machine that proved it.

## What the prompt asks for

- Each random stream is addressed by seed, stream, day, phase and index, and a weather change never perturbs markets.
- State, prompts, catalogs and results hash identically across processes and locales.
- Different call ids and batch groupings end in the same final state identity.
- A standard run hashes identically with or without realism code, and absent zone, grid or cohort keys are legacy-identical.
- A divergent system set throws rather than silently changing the physics.
- A mismatched common seed set is rejected, and replicate seeds are derived deterministically.
- Every metamorphic or nightly harness result maps to a published gate.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run identity card (seed, ruleset, version, hash) | no | no | partial | Runs table has run, provider/model, season, outcome, NAV, profit, artifacts only `RunsScreen.tsx:107-116`; RunDetail shows manifest ruleset, catalog hash, state hash `RunDetail.tsx:250-279`; the seed is deliberately absent `:255` |
| Replay a run | partial | partial | no | Replay panel with frames, hash, paging, inspect, diff `RunDetail.tsx:284-484`; no "replay with different call ids / batching" action |
| Compare two runs | partial | partial | no | Compare view with A/B cards and NAV chart `CompareScreen.tsx:105-189`; seed-match note `:125-134`; no ruleset, no divergence frame |
| First differing field with both values | no | no | no | Frame diff lists sections with changed/same and a summary string `RunDetail.tsx:446-481`; no field-level first divergence |
| Stream address table | no | no | no | Streams are addressed by seed/stream/day/phase/index in `core/rng.ts:88-103`; nothing exposes an address in the UI |
| Ruleset refused when mixed | no | no | no | `rulesetId` exists on the run route `routes/runs.ts:90-91`; Compare never reads it `CompareScreen.tsx:39-52` |
| System-order divergence stops the run | partial | partial | partial | Engine throws on a mismatched system set `tick.ts:80-110`; no UI card reports the names |
| Seed-set panel with rejection | no | no | no | Common-seed assignment and commitment exist `season-seed.ts:20-46`; no panel in the dashboard |
| Gate board with verifier ids | partial | partial | partial | EvidenceCard shows validity rows with states including "missing verifier" `evidence-card.tsx:20-97`; rows are assembled from artifact facts `validity-summary.ts` and carry no verifier id |
| Divergence log | no | no | no | Nothing collects mismatches for review |

## Gaps

- The Runs table is a scoreboard, not an identity list: no seed, no ruleset, no hash, no version pin, so two runs can only be told apart by id and time (`RunsScreen.tsx:107-116`). The identity data exists on the run detail (`RunDetail.tsx:250-279`) and the route (`routes/runs.ts:90-91`).
- The Compare screen compares NAV and cash curves but not identities: it does not show ruleset, version or hash, and it does not refuse a mixed-ruleset pair even though the prompt treats that as a hard error. It does warn on different seeds (`CompareScreen.tsx:125-134`), which is the right instinct applied to one field only.
- The replay diff is section-level. It cannot answer "the first frame where they diverge and what each side had", which is the auditor's central question.
- There is no stream table: `drawUniform` addresses every draw by seed, stream, day, phase and index (`core/rng.ts:88-103`), but a bleed would be invisible to the player.
- Gate evidence is presented as five server-assembled rows (`manifest`, `archive`, `ranking`, `outcome`, `provenance`); a row can read "missing verifier" (`evidence-card.tsx:6-12`), which is honest, but there is no verifier id and no link to the harness result behind a pass.
- Nothing surfaces a system-order divergence; if the tick throws, the run fails with whatever generic error reaches the UI.
- The seed set is entirely backend: no panel lists the common seeds, the replicate derivation, or a rejection reason.
- No divergence log exists, so a found mismatch cannot be recorded as a finding from the UI.

## Proposed UX

- **Run card** (Runs table row, expanded): seed commitment (never the raw seed when blind), ruleset, engine version, schema, final hash as a short monospace prefix with a copy button and "prefix of 12 of 64", and the date. A seeded run with a visible seed shows it; a committed one shows "seed committed: 9f2c…".
- **Compare view, identity-first:** two side cards each with run id, mode, ruleset and hash prefix. If the rulesets differ, a refusal card replaces the chart: "These runs are not comparable: one is standard, one is realism_v1. Pick a run in the same ruleset." with a matching-run list.
- **Verdict strip:** "Identical final identity" with both prefixes aligned and a check, or "Diverged at frame 914" with the first differing field, both values, and the run pair - plus a "Replay that frame" button and a "Record as finding" button.
- **Stream table** (Evidence tab): for a selected drawn value - stream name, seed commitment, day, phase, index, and the value - with a filter by stream; a bleed is visible when two domains share an address.
- **Gate board:** each gate as a row with its id, label, state (pass / fail / missing verifier / self-attested / not reported), the verifier id, and a link to the harness result. An aggregate never collapses to green unless every child row is pass.
- **Seed set panel:** the common seeds, the replicate derivation formula in words, and a red rejection row naming the offending seeds.
- **System-order card:** when the tick refuses, "The run stopped: the system set did not match the canonical order" with the missing and extra system names and a copyable report.
- **Divergence log:** every mismatch recorded with its run pair, field, frame and a status (open / explained / fixed).
- **Primary flow:** open a run → read its identity → replay with a different call pattern → compare → read the verdict or the first divergence → trace a value to its stream → map the result to a gate → record evidence or a finding.

## Data and server needs

- Add `rulesetId`, `engineVersion`, `schemaVersion`, `seedCommitment` and `finalStateHash` to the runs list projection (`routes/runs.ts:90-91` already carries the ruleset on the detail).
- Add `compareEligibility` (seed, ruleset, version) to the compare response and render the refusal client-side; `sameSeed` is already computed `routes/runs.ts:747-749`.
- Return a first-divergence object (`frame`, `path`, `leftValue`, `rightValue`) from the replay diff, not only per-section summaries (`RunDetail.tsx:446-481` consumes `FrameDiffView`).
- Expose a bounded stream-address lookup (`stream`, `day`, `phase`, `index`, `value`, `commitment`) through a read-only route; never return the raw seed when `redactSeeds` applies (`observation.ts:77`).
- Add `verifierId` and an evidence link to each `ValidityGateRowView` (`validity-summary.ts`), and keep the `missing-verifier` state distinct from `pass`.
- Return the system-set divergence names (`missing`, `extra`) from the tick guard (`tick.ts:80-110`) as a typed run failure.
- Keep hashes full in the payload with a stated display prefix; the copy button must copy the full hash.

## Accessibility

- Keyboard path through the run list, the compare inputs, the diff and the gate board.
- Status is icon + text + colour: identical, divergent, unverified, rejected.
- Hashes are monospace with a copy button and a stated prefix length; diffs are text with context lines, readable by a screen reader.
- Reduced motion: no hash scramble; values settle immediately (`global.css:216-219`).
- Tables have captions and scoped headers, as the existing evidence tables do (`pest-desk.tsx:414-421` style).

## Player mental model and learnability

- **Prerequisites:** the same seed should produce the same run, and a benchmark's score depends on that.
- **Likely misconception:** that a green summary means the gate ran. The correction: every gate expands to its verifier result, and an unlinked gate reads unverified.
- **First success:** replay one run with different call ids and see the identical final hash.
- **Teaching order:** run identity → call-pattern invariance → cross-process/locale hash → stream isolation → ruleset contract → system order → gate evidence.
- **Safe practice:** everything is read-only evidence; a replay creates a new run and never mutates the original (`RunDetail.tsx:284-484`).

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every aggregate expands to its gate rows; recovery: the failing row links to evidence.
- **A diff is misread as a regression** - prevention: each side is labelled with its run, mode and ruleset; recovery: open the replay for the exact frame.
- **A provisional result is read as final** - prevention: status labels distinguish provisional and final; recovery: compare against the next run.
- **A hash prefix is trusted as the whole identity** - prevention: the full hash is available with copy and the prefix length is stated; recovery: compare the full values.

## Emotional experience and pacing

- **Before:** healthy skepticism.
- **During:** diligence while tracing a value to its stream and a gate to its verifier.
- **After:** confidence when the numbers reconcile; a useful unease when they do not.
- **Peak and ending:** the peak is the identical hash after a deliberately different call pattern; the ending is a release seal that every gate row supports. Remove blind trust: no green without a trace.

## Juice and feedback moments

- **Hashes match** (level 2): the two prefixes align with a check chip and the word "identical"; reduced motion: static; sound: none.
- **Divergence found** (level 2): the differing field is held with both values; reduced motion: static; sound: one low note, opt-in.
- **Gate verified** (level 1): the gate row ticks with its verifier id, no celebration; reduced motion: static tick; sound: none.
- **Release sealed** (level 3, milestone): the seal settles with the run reference; reduced motion: static seal; sound: quiet completion, opt-in.

## Open questions

- How much of the evidence should a non-researcher ever see?
- Should the Compare view ever mix boards? (No - but how is that made obvious?)
- Is a hash meaningful to a student, or should it always sit behind "show proof"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A replay with different call ids or batching reaches the same final state identity, or the divergence is shown at the first frame.
- [ ] Standard runs hash identically with and without realism code.
- [ ] A mixed-ruleset comparison is refused with a reason.
- [ ] Each gate row expands to a verifier result, and an unlinked gate reads unverified.
- [ ] A seed-set mismatch is rejected with the offending seeds named.
- [ ] A system-order divergence stops the run with the names, never silently.

## Core dependencies (out of scope)

- RNG streams and canonical hashing are core authority (`core/rng.ts`, `core/canonical.ts:56-72`); the UI displays addresses and hashes and never computes its own.
- Tick order and the divergence guard are engine authority (`tick.ts:80-110`); the UI reports the refusal.
- Season seed derivation and common-set checks are season-manager authority (`season-seed.ts:20-46`); the UI shows accept or reject.
- Gate and harness verdicts come from the validity layer (`validity-summary.ts`); the UI maps them to rows and never upgrades an unverified gate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The Runs table is a scoreboard, not an identity list: no seed, no ruleset, no hash, no version pin, so two runs can only be told apart by id and time (`RunsScreen.tsx:107-116`). The identity data exists on the run detail (`RunDetail.tsx:250-279`) and the route (`routes/runs.ts:90-91`).
  - The Compare screen compares NAV and cash curves but not identities: it does not show ruleset, version or hash, and it does not refuse a mixed-ruleset pair even though the prompt treats that as a hard error. It does warn on different seeds (`CompareScreen.tsx:125-134`), which is the right instinct applied to one field only.
  - The replay diff is section-level. It cannot answer "the first frame where they diverge and what each side had", which is the auditor's central question.
  - There is no stream table: `drawUniform` addresses every draw by seed, stream, day, phase and index (`core/rng.ts:88-103`), but a bleed would be invisible to the player.
  - Gate evidence is presented as five server-assembled rows (`manifest`, `archive`, `ranking`, `outcome`, `provenance`); a row can read "missing verifier" (`evidence-card.tsx:6-12`), which is honest, but there is no verifier id and no link to the harness result behind a pass.
  - Nothing surfaces a system-order divergence; if the tick throws, the run fails with whatever generic error reaches the UI.
  - The seed set is entirely backend: no panel lists the common seeds, the replicate derivation, or a rejection reason.
  - No divergence log exists, so a found mismatch cannot be recorded as a finding from the UI.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
