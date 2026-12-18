# Nightly harness gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/11-nightly-harness-gate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Not supported - the nightly harness, its blocking report, its 20,000-example minimum and its hashed artifact exist in validity authority and the release workflow runs the nightly step, but the dashboard exposes only a V11 gate row marked `not-evaluated`, an "Not in this run record" note, and an advisory Baselines card. There is no Nightly card, no failure-group list, no sample-count display, no artifact-consumer panel, no "runs vs checks a script exists" wiring distinction and no regression probe. Newly noted this run: the `release-evidence.ts` V11 note now names the exact wiring seam and artifact files (`dist/nightly-report.json`, `dist/release.json`, only `blocked`/`reportHash` forwarded), and the released gate minimums are concrete (20,000 examples, 2 driver samples, `requireMinimums`) - the dashboard ships neither number.

## What the prompt asks for

- See the master seed, example count and driver samples actually executed.
- Read the blocking report: `blocked`, example failures, metamorphic failures, exploit violations, driver samples and the seed-set hash.
- Probe a regression by lowering samples or tampering with a driver, and see `blocked` flip with a nonzero exit.
- Keep a content-hashed nightly artifact that can be reviewed, with its consumers listed.
- Feed baseline regression evidence into the V1-V9 decision.
- Wire the release workflow to run the gate, not merely check that a script exists.
- See the nightly entry as a blocking entry in the release result; its absence is the finding.
- Label a printed-but-unread report as advisory, never as a pass.
- Present all of this in the Integrity desk / evidence view, with brief Manual forms and an AI job detail.
- Show pass / blocked / not-run / probe states as icon plus text, with tabular counts and copyable hashes at 360 px.

## Current UX support

Legend: yes = rendered end to end; partial = a label, count or shell exists but the loop is incomplete; no = nothing reaches the screen. All of the named surfaces are **evidence views** (Runs → run detail → Report), which the mode policy places at Functional → Reliable with juice 0; the in-game Integrity desk is farm-integrity (insurance, NAV residual, adversarial probes), not validity (`integrity-desk.tsx:326-410`, `integrity-plan.ts:332-380`).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| V11 row present in the release ladder | no | no | partial | `release-panel.tsx:205-207` maps `release.gates`; V11 is labelled `nightly harness verifier` in `validity-summary.ts:108`, but its state is `not-evaluated` (`validity-summary.ts:553-562`) |
| Master seed and executed sample counts | no | no | no | Engine has `masterSeed`, `examples`, `driverSamples` (`nightly-harness.ts:73-75,259-261`); no route projects them (`routes/runs.ts:672-728`) |
| `blocked` / baselinePass / failure groups | no | no | no | `blocked`, `exampleFailures`, `metamorphicFailures`, `driverSamples` exist (`nightly-harness.ts:41-52,335-351`); gate evidence is a single string in `gates.ts:662-667`, never supplied to the UI |
| Seed-set hash / artifact hash copyable | no | no | no | `reportHash` and seed digests are computed (`nightly-harness.ts:101-107`); only `BaselineSection` prints seed digests (`evidence-card.tsx:519-523`) |
| 20,000-example minimum shown beside samples | no | no | no | `NIGHTLY_EXAMPLE_COUNT = 20_000`, `NIGHTLY_DRIVER_SAMPLES = 2` (`nightly-harness.ts:62-69`); not published |
| Artifact consumers / "none" as a finding | no | no | no | The V11 not-published row names the two artifacts and what is forwarded (`release-evidence.ts:99-104`); there is no consumer list |
| "Runs the gate" vs "checks a script exists" wiring | no | no | no | Only the static completeness wiring claim exists (`validity-summary.ts:513-518`); nothing distinguishes execution from a metadata check |
| Regression probe with expected vs observed state | no | no | no | No probe concept in `evidence-card.tsx`, `release-panel.tsx` or `release-evidence.ts` |
| Release result list with the nightly entry | no | no | no | `ReleasePanel` shows V1-V13 rows and a missing-gate chip list (`release-panel.tsx:155-174`), not a release-command result list |
| Advisory label for a printed-only report | partial | no | no | "Not in this run record" section labels unavailable evidence (`release-panel.tsx:249-268`); it does not say the nightly was printed and unread |
| Honest "not run" vs zero failures | partial | no | no | Generic states include `not-evaluated` / `not-reported` (`evidence-card.tsx:9-16`), but gate rows never carry a per-group "not run" state |
| Receipt retained after a run or release attempt | no | no | no | `EvidenceDrawer` shows a gate snapshot (`release-panel.tsx:294-325`); nothing persists an attempt outcome |
| Empty state with next action | partial | no | no | "No release report is stored with this run" (`validity-summary.ts:594-595`); the empty-state text in the prompt ("Run the gate with a master seed") is absent |
| Keyboard / 360 px / axe-clean on the probe | partial | n/a | n/a | Tables use `overflow-auto` with captions and `<th scope>` (`release-panel.tsx:180-209`); no probe dialog exists to audit |

## Gaps

- **The route attaches no release report.** `/api/runs/:runRef/release` calls `buildValidityRelease(summary)` with no second argument (`routes/runs.ts:727`), so `buildReleaseGates` returns every gate as `not-evaluated` with "release evidence for this gate is not attached to the run" (`validity-summary.ts:553-562`) and `publishable` is always false (`validity-summary.ts:587-600`). V11's nightly evidence string can never appear.
- **The evidence card has no V11 section.** `EvidenceCard` renders only validity rows, completeness, security, baselines and catalog provenance (`evidence-card.tsx:739-813`). There is no nightly failure-group list, seed card or artifact panel.
- **The only nightly text is a "not published" label.** `NOT_PUBLISHED_RELEASE_EVIDENCE` carries `V11-nightly` with the reason that the report is a release-workflow step and neither artifact is stored or served (`release-evidence.ts:99-104`); `ReleasePanel` prints it as a muted sentence (`release-panel.tsx:257-267`). There is no expand, no consumer list and no source link.
- **Sample counts are not projected.** The report view's `ValiditySecurityView` exposes tool/scan fields (`validity-summary.ts:445-453`), and `baselines` exposes driver ids and seed digests (`evidence-card.tsx:509-524`), but neither exposes nightly `examples`, `driverSamples` or `masterSeed`.
- **Minimums are invisible.** `nightly-harness.ts:62-69` defines 20,000/2 and `requireMinimums` (`nightly-harness.ts:79-83`), and the release verifier throws below minimums (`nightly-harness.ts:374-379`); the dashboard shows no number beside the V11 row, so "a small run passed" cannot be detected by a player.
- **No wiring distinction.** The only wiring text is the hard-coded `releaseConsults: true` with step `validity:gates --collect -> publish` (`validity-summary.ts:460,513-518`); it cannot tell whether the nightly gate was executed or only its script name checked.
- **No probe or receipt.** Nothing in `src/_astro` lowers samples, tampers a driver, compares expected/observed `blocked`, or keeps a release-attempt receipt. The only "receipt" is the gate evidence drawer (`release-panel.tsx:294-325`), which is a snapshot, not an attempt outcome.
- **The Integrity desk is the wrong desk.** The in-game Integrity desk covers insurance APH, collateral, NAV residual and six probe classes (`integrity-desk.tsx:326-410`, `integrity-plan.ts:332-380`), so a player following the prompt's "Integrity > Nightly" path finds nothing. The evidence view lives at Runs → run detail → Report (`RunDetail.tsx:673-712`).

## Proposed UX

One evidence surface, not a new desk: extend the **Report** tab on run detail with a Nightly gate card above the existing Release panel, and reuse the **Evidence drawer**, **Badge**, **table** and **plan queue** patterns.

- **Nightly card** (ledger, level 0): a header badge reading `Nightly · blocked` or `Nightly · passed`, with a copyable seed-set hash and a last-run stamp. Below it, four counts: examples executed / minimum, driver samples executed / minimum, failure groups, and the `blocked` state. If no report is attached, the card reads "No nightly report yet. Run the gate with a master seed to produce one." - never a green tick.
- **Failure groups**: four expandable rows - Examples, Metamorphic, Exploit, Drivers - each with a count and an entry list (id + plain reason). An unexecuted group reads "not run", not "0 failures". Opening a group pushes an Evidence drawer section with the raw entries, with copyable ids.
- **Master seed and sample steppers**: whole-number inputs, labelled `Master seed`, `Examples`, `Driver samples`; prefilled from the last attached report, each showing its minimum beside it. `Run` is disabled below minimums with the reason on the button face.
- **Artifact panel**: content hash, a one-line manifest of what it contains, and a consumer list. "none" is a finding chip, not a blank. Use the same "not published" vocabulary the release panel already uses (`release-evidence.ts:99-104`) but make it an explicit row with a `File finding` action.
- **Wiring panel**: two rows - "Release runs the nightly gate" and "Release checks that a script exists" - with icon + word states. A metadata-only check is amber with the plain sentence "a script name is not a verdict".
- **Regression probe card** (labelled test): preselects the group under inspection; two choices, "lower sample count" and "tamper driver sample", with the expected result ("`blocked` flips, exit is nonzero") beside the observed result. A `Restore` button returns the real report; the card keeps both states until dismissed. No raw driver id field.
- **Release result list**: one row per gate entry, with the nightly entry present or explicitly "absent - finding". This list is visible **before** Release is pressed and is copied into the receipt afterwards.
- **Receipt**: seed-set hash, group counts and the `blocked` state that decided the outcome, rendered as an in-card ticket with `Download JSON` already available (`evidence-card.tsx:830-846`).

Primary flow: Runs → run detail → Report → Nightly card → open a failure group → Artifact → Wiring → Probe → read the denied release → `File finding` or `Restore`.

## Data and server needs

- Attach a release report to `/api/runs/:runRef/report` and `/release` so `buildValidityRelease` (`validity-summary.ts:579-613`) receives real gate results; today both routes build from the run record only (`routes/runs.ts:672-728`).
- Publish a `nightly` view on `RunReportView`: `masterSeed`, `examples`, `driverSamples`, `minimums`, `blocked`, `baselinePass`, failure-group arrays, `reportHash`, `seedSetHash`, artifact path and consumer ids. The engine already produces all of these (`nightly-harness.ts:41-52,335-351,384-406`).
- Add a read-only probe route that runs the harness on a copy with lowered samples or a tampered driver and returns expected/observed `blocked` plus exit code. Never persist probe output into the real run.
- Publish the release workflow's nightly step verb (`run` vs `exists`) from the release tooling; do not infer it from `validity:gates --collect -> publish`.
- Redaction: hashes are digests only; the master seed is a whole-number label, not a secret, but a disclosed seed should follow the seed-disclosure policy. Driver ids are copyable but must be paired with plain names. Probe runs must be marked unranked/practice.

## Accessibility

- Keyboard path through the failure groups, artifact table, wiring rows and probe dialog; focus returns to the originating group on close.
- Every state is icon + text: `passed`, `blocked`, `not run`, `probe`. The word "blocked" is announced (`role="status"`), never colour alone.
- Counts, hashes and seeds use tabular figures; the seed-set hash is copyable as a whole string.
- Reduced motion: the blocked state settles instantly; no pulsing, no alarm animation.
- Tooltips on first use for "nightly harness", "driver sample", "metamorphic relation" and "seed-set hash".
- 360 px: failure groups and the release result list stack, group headers and `Restore` are 44 px, tables keep captions and `<th scope>` and use the existing `overflow-auto` wrapper (`release-panel.tsx:180-209`).
- Axe clean (no serious/critical) with the probe dialog open; each group's accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** a nightly harness samples a seeded set; a blocking report has named failure groups; a release result is a list of gate entries.
- **Likely misconception:** "the report was printed, so it was reviewed." Printing is not gating; the dashboard must show whether the release result consulted a blocking entry.
- **First success:** open a blocked nightly report, see its failure groups, and find the nightly entry in the release result list.
- **Teaching order:** samples → `blocked` → failure groups → artifact → wiring → regression probe.
- **Safe practice:** the probe lowers samples or tampers a driver on a copy; `Restore` is one action and cannot edit a published run.

## Usability risks

- **A green nightly badge hides `blocked: true`** - prevention: the badge is driven by `blocked` and groups stay expandable; recovery: open the report.
- **The artifact has no consumer** - prevention: the consumer list says "none" as a finding; recovery: `File finding` from the artifact row. The current "not published" line (`release-evidence.ts:99-104`) is a lead, not a diagnosis.
- **A metadata check is read as execution** - prevention: the wiring panel separates "runs" from "checks a script exists"; recovery: file a finding.
- **A small run passes because minimums are hidden** - prevention: show 20,000 / 2 beside the entered counts (`nightly-harness.ts:62-69`); recovery: rerun at minimum.
- **A probe that fails to flip `blocked` is called flaky** - prevention: expected and observed states sit side by side; recovery: file a finding from the probe card.
- **A stale report is read as fresh** - prevention: label the report with the seed it ran under and the field with the pending value; recovery: rerun before reading.

## Emotional experience and pacing

- **Before:** skepticism - a nightly log is easy to trust and easy to ignore.
- **During:** diligence, with a watcher's satisfaction as each failure group opens.
- **After:** confidence when the gate is wired and blocking; concern when it was only printed.
- **Peak and ending:** the peak is the regression probe holding a release; the ending is a wired nightly gate or a filed finding.
- **Feeling to remove:** the false comfort of a green badge over an unevaluated gate (`release-panel.tsx:155-158`).

## Juice and feedback moments

Evidence view - level 0 ledger throughout; no confetti, no screen shake, no celebratory motion (juice policy, UX_LENS mode table).

- **Nightly gate passes** (level 0): the card settles with its hash; reduced motion: instant; sound: none.
- **A regression blocks** (level 1, instrument): a calm amber card with group counts; reduced motion: static card; sound: one low note, opt-in, with a visual twin.
- **Release held by the nightly gate** (level 1): a static stamp on the release entry; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see the nightly gate at all, or is it strictly an operator/researcher surface?
- How many examples and driver samples are enough to trust a night, and should the 20,000 minimum vary by season length?
- Should the nightly block every release or only releases whose season it covers?
- How do we present a flaky nightly without "it usually passes" becoming the norm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action (release, probe) has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The nightly card shows the master seed, example count and driver samples actually executed.
- [ ] The blocking report shows `blocked`, each failure group and the seed-set hash.
- [ ] A regression probe flips `blocked` and produces a nonzero exit.
- [ ] The artifact lists its consumers, or the absence is shown as a finding.
- [ ] The release workflow runs the gate and the release result lists the nightly entry; its absence is a finding.
- [ ] No raw driver id, hash or script name appears without a plain name (`release-panel.tsx:260-265` is the current violation).
- [ ] Master seed and sample counts are whole-number, bounded, defaulted and labelled with their 20,000 / 2 minimums.
- [ ] The nightly entry is visible before the release attempt and in its receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test lowers the samples and asserts `blocked` flips and the run exits nonzero.

## Core dependencies (out of scope)

- The nightly harness, its 20,000/2 minimums, `requireMinimums` and the blocking report are validity authority (`nightly-harness.ts:62-83,256-406`).
- The seed-set hash, artifact builder and which fields reach `dist/release.json` are validity/release authority (`release-evidence.ts:99-104`).
- Gate evaluation (`gates.ts:644-667`) and the release workflow decide publication; the UI displays the verdict and whether it was consulted.
- Baseline recomputation and calibration bands are validity authority; the UI shows the projection it receives.
