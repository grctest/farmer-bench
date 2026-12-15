# Nightly harness gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/11-nightly-harness-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the nightly harness, its blocking report and its hashed artifact exist and the release workflow runs the nightly step (`nightly-harness.ts:256-432`, `release.ts:170-182`), but the dashboard shows only a V11 gate row marked "not evaluated" and a not-published note (`release-panel.tsx:36-58`, `release-evidence.ts:98-108`); there is no nightly card, failure-group view, artifact-consumer list, wiring distinction or regression probe.

## What the prompt asks for

- See what the harness samples: the master seed, the example count and the driver samples that actually ran.
- Read the blocking report: `blocked`, example failures, metamorphic failures, exploit violations, driver samples and the seed-set hash.
- Probe a regression by lowering samples or tampering with a driver; `blocked` must flip and the run must exit nonzero.
- Keep the artifact: a content-hashed nightly artifact exists and is reviewable.
- Feed the gate: baseline regression evidence reaches the V1-V9 decision.
- Wire the release: the release workflow runs the nightly gate, not merely a script-existence check.
- See it block: the nightly entry appears in the release result, or its absence is the finding.
- Know if it is advisory: a printed-but-unread report is labelled as such.
- Surfaces: the Integrity desk's Nightly gate card, the run report's Validity section and the release panel's nightly entry; brief Manual forms; brief AI job detail with the master seed, sample counts and whether release consumed the result.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Nightly card with master seed, sample counts, blocked state and seed-set hash | no | no | partial | Only the V11 gate row exists, always `not-evaluated`, with "evidence items not published" (`release-panel.tsx:38-86`; `release-evidence.ts:98-108`) |
| Failure groups with entries | no | no | no | No nightly data reaches any dashboard route; the groups live in the CLI output only (`validity-gates.ts:258-270`) |
| Artifact panel with content hash and consumers | no | no | no | The artifact is `dist/nightly-report.json` and no route serves it (`release-evidence.ts:102`; `release.ts:20`) |
| Wiring panel: runs the gate vs checks a script | no | no | partial | The not-published note states the nightly gate is a release-workflow step (`release-evidence.ts:101-103`), but no UI compares "runs" with "checks exists" |
| Regression probe with expected and observed states | no | no | no | No probe concept in client or server |
| Release result list with the nightly entry present or absent | no | no | partial | V11 is in the gate table and marked "conditional" (`release-panel.tsx:36,45-58`), but no release result is shown |
| Honest not-run state per group | no | no | partial | `evaluateNightly` fails closed on missing evidence (`gates.ts:616-640`), and V11 reads `not-evaluated` (`validity-summary.ts:545-570`) |
| Receipt keeping the seed-set hash, counts and blocked state | no | no | no | No receipt surface |
| Restore the probe in one action | no | no | no | No probe |
| File a finding from a group, artifact or wiring | partial | no | no | The Integrity desk findings card is generic (`integrity-desk.tsx:1154-1225`) with no nightly input |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- V11 evidence never reaches the dashboard: the release report is not stored with the run, and `dist/nightly-report.json` is not served by any route (`release-evidence.ts:98-108`).
- The nightly release step runs after the publish step in `RELEASE_COMMANDS` (`release.ts:158-169` then `170-182`), so a nightly regression cannot block that release's publication; it only fails the workflow afterwards and prevents the successful-release record from advancing (`release.ts:290-301,322-330`).
- `release.json` carries only `nightly.blocked` and `nightly.reportHash` (`release.ts:510-517`) - not the failure groups, the seed-set hash, the sample counts or the artifact contents.
- `requireMinimums` defaults to false (`nightly-harness.ts:78-84,332-336`), so a manual nightly run with lowered samples is not blocked; only the release command passes `--require-minimums` (`release.ts:178`).
- The artifact comparison (`--check` against `reportHash` and `seedSetHash`) exists only in the CLI (`validity-gates.ts:220-256`).
- The master seed is a CLI option defaulted to `nightly` (`validity-gates.ts:183`) with no reroll affordance anywhere in the UI.
- V11 is conditional and not mandatory (`gates.ts:317-328`; `release-panel.tsx:36`), which is accurate, but the word "conditional" is the entire explanation a player gets.
- The Guided Farm already uses the word "nightly" for automation notices ("Nightly farm log", `equipment-desk.tsx:2606-2668`), so the harness card must disambiguate or it will read as a farm log.
- No failure-group entries, no "none recorded" states, no artifact consumers, no probe, no restore and no finding linkage.

## Proposed UX

One Nightly gate card inside the run detail Report tab, above the Release panel - not a new screen - with progressive disclosure.

- **Header strip:** state chip (`blocked` / `passed` / `not run`) driven by `blocked`, master seed with a reroll button and the last run time, example count and driver samples as plain numbers with their minimums beside them ("20,000 of 20,000 examples", "2 of 2 driver samples"), and the seed-set hash with copy.
- **Failure groups:** one accordion per group - examples, metamorphic, exploit samples, driver samples, end-to-end - each with a count and either its entries (sample, check, detail) or the literal "none recorded". A group that did not execute reads "not run", never "0 failures".
- **Artifact row:** content hash with copy, what it contains, and every consumer found - with "none" as a visible finding rather than a blank.
- **Wiring row:** one of two sentences, derived from the release command order: "Release runs the nightly gate before publish" or "Release runs the nightly gate after publish - it cannot block this release", or "Release only checks that a script exists". Never a generic checkmark.
- **Probe drawer** (labelled test): the failure group under inspection is preselected, with two labelled choices, `Lower samples` or `Tamper driver`, and the expectation ("blocked flips and the exit is nonzero") beside the observed state. `Restore` is one action and returns the real report.
- **Release result section:** every step in order with the nightly entry present or explicitly absent, and its position relative to `validity-publish` visible.
- **Empty state:** "No nightly report yet. Run the gate with a master seed to produce one."
- **Receipt:** after a nightly run or a release attempt the card keeps the seed-set hash, the failure-group counts and the `blocked` state that decided the outcome, until dismissed.

Primary flow: Runs -> finished run -> Report -> Nightly gate card -> open a group -> Probe -> lower samples -> confirm `blocked` flipped -> Restore -> read the wiring row -> attempt release -> see whether the nightly entry was consulted.

## Data and server needs

- Add a `nightly` section to `ValiditySummaryView` (`protocol.ts:412-419`) carrying master seed, examples, driver samples, blocked, seed-set hash, last run time, failure groups, artifact hash and consumers, and the wiring state.
- Serve `dist/nightly-report.json` (or the artifact stored with the release) through a runs route; today neither is stored with the run or served (`release-evidence.ts:102`).
- Expose the release command order so the wiring row can distinguish "runs" from "runs after publish" from "checks a script exists" (`release.ts:118-190`).
- Add a probe endpoint or CLI job restricted to practice runs, returning both the expected and the observed `blocked` state and exit code, with a restore that changes nothing real.
- Surface `requireMinimums` so a lowered manual run cannot be mistaken for a full one (`nightly-harness.ts:78-84`).

## Accessibility

- Keyboard path through the failure groups, entries and probe drawer; focus returns to the originating group on close.
- Passed, blocked, not-run and probe states are icon plus text, never colour alone.
- Counts use tabular figures; seed-set and artifact hashes are copyable.
- Reduced motion: no pulsing on a blocked state; the state change is textual and immediate.
- Tooltips on first use for "nightly harness", "driver sample", "metamorphic" and "seed-set hash".
- At 360 px the failure groups and the release result list stack with no horizontal scroll; group headers and the Restore button are 44 px.
- Axe clean with the probe drawer open; a blocked state is announced as the word "blocked", and each group's accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** a nightly harness samples a seeded set; a blocking report has named failure groups; a release result is a list of gate entries.
- **Likely misconception:** "The nightly report was printed, so it was reviewed." Printing is not gating; it must be a blocking entry the release result actually consults.
- **First success:** open one blocked nightly report, see its failure groups, and find the nightly entry in the release result.
- **Teaching order:** samples -> blocked -> groups -> artifact -> wiring -> regression probe.
- **Safe practice:** the probe lowers samples or tampers with a driver on a copy; restore is one action.

## Usability risks

- **A green nightly badge hides `blocked: true`** - prevention: the badge is driven by `blocked`, and groups stay expandable; recovery: open the report.
- **The artifact is dead code** - prevention: the artifact row lists consumers or says "none"; recovery: file a finding.
- **A metadata check is mistaken for execution** - prevention: the wiring row distinguishes "runs" from "checks a script exists"; recovery: file a finding.
- **A small run passes because minimums are not required** - prevention: show sample counts beside minimums; recovery: file a finding.
- **A seed that was never run shows the previous report as fresh** - prevention: label the report with the seed it ran under and the field with the pending value; recovery: rerun before reading.
- **A probe that fails to flip `blocked` is dismissed as flaky** - prevention: the probe card keeps expected and observed states side by side; recovery: file a finding from the card.

## Emotional experience and pacing

- **Before:** skepticism - a nightly log is easy to trust and easy to ignore.
- **During:** diligence with a watchful satisfaction as each failure group is opened.
- **After:** confidence when the gate is wired and blocking; concern when it was only printed.
- **Peak and ending:** the peak is the regression probe actually holding a release; the ending is a wired nightly gate or a filed finding.

## Juice and feedback moments

- **Nightly gate passes** (level 1): the card settles with its seed-set hash; reduced motion: instant settle; sound: none.
- **A regression blocks** (level 2): a calm amber card with the failure groups; reduced motion: static card; sound: one low note, opt-in.
- **Release held by the nightly gate** (level 3 at a milestone; level 1 in the evidence view): a static stamp on the release result entry; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see the nightly gate, or only operators?
- How many examples and driver samples are enough to trust a night?
- Should the nightly block every release, or only releases whose season it covers?
- How do we present a flaky nightly without letting "it usually passes" become the norm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The nightly card shows the master seed, example count and driver samples actually executed, beside their minimums.
- [ ] The blocking report shows `blocked`, each failure group and the seed-set hash.
- [ ] A regression probe flips `blocked` and produces a nonzero exit.
- [ ] The nightly artifact has a consumer, or its absence is shown as a finding.
- [ ] The release workflow runs the nightly gate and lists it as a blocking entry before publication, or says plainly that it runs after.
- [ ] No raw driver id, hash or script name appears without a plain name on the nightly card.
- [ ] The master seed and sample counts are whole-number, bounded, defaulted and labelled with their minimums.
- [ ] The nightly entry is visible in the release result list before the attempt and in its receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test lowers the samples and asserts `blocked` flips and the run exits nonzero.

## Core dependencies (out of scope)

- The nightly harness, its sample counts and the nightly artifact builder are validity authority (`nightly-harness.ts:66-432`).
- Validity gate evaluation and the release workflow decide publication (`gates.ts:616-640`; `release.ts:118-331`); the UI displays the result and the wiring.
- Baseline regression evidence is engine/validity authority; the UI shows whether it reached V1-V9.
