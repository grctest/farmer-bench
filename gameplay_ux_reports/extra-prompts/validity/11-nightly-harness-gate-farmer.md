# Nightly harness gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/11-nightly-harness-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the seeded nightly harness, its blocking report, its hashed artifact and a release step that runs it all exist, but nothing in the dashboard shows the samples, the failure groups, the artifact or whether the release consumed the result.

## What the prompt asks for

- See what the nightly sampled: master seed, example count and the driver samples that actually ran.
- Read the blocking report: `blocked`, example failures, metamorphic failures, exploit violations, driver samples and the seed-set hash.
- Probe a regression (lower samples or tamper with a driver) and see `blocked` flip with a nonzero exit.
- Keep a content-hashed nightly artifact that is reviewable, and know who consumes it.
- Feed baseline regression evidence into the V1-V9 decision.
- Verify the release workflow runs the nightly gate rather than only checking that a script exists, and see it as a blocking entry in the release result.
- Label an advisory, printed-but-unread report as advisory.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Nightly card: master seed, samples, blocked, seed-set hash | no | no | no | `BlockingReport` (`src/farmbench/validity/nightly-harness.ts:42-58`) is produced only by `scripts/validity-gates.ts:171-272` and printed as JSON; no component imports it |
| Failure groups with entries and "none recorded" | no | no | no | `exampleFailures`, `metamorphicFailures`, `exploitSamples`, `endToEndFailures` (`nightly-harness.ts:44-49`) never reach a route |
| Reviewable content-hashed artifact with consumers | no | no | no | `buildNightlyArtifact` (`nightly-harness.ts:422-432`) writes `reportHash`; `scripts/release.ts:468,510-513` reads it only to copy `blocked` / `reportHash` into `dist/release.json` |
| Wiring panel: runs the gate vs checks a script | no | no | no | The release step does run it (`scripts/release.ts:171-181`), but no surface reports that; `RELEASE_COMMANDS` is script-only |
| Regression probe flipping `blocked` and exit code | no | no | no | `--examples` / `--driver-samples` exist on the CLI (`scripts/validity-gates.ts:53-55`); no UI probe, no restore |
| Minimum sample counts beside the run | no | no | no | `NIGHTLY_EXAMPLE_COUNT = 20_000` (`nightly-harness.ts:66`), `NIGHTLY_DRIVER_SAMPLES = 2` (`:69`); `requireMinimums` defaults false (`scripts/validity-gates.ts:194`) and only the release step passes it (`release.ts:178`) |
| Release result list with the nightly entry present or absent | no | no | no | `release.json` gets `nightly.blocked` / `reportHash` (`release.ts:510-513`); no release result list is served anywhere |
| Honest "not run" instead of "0 failures" | no | no | no | No UI reads the groups at all |
| Advisory label for a printed-but-unread report | no | no | no | V11 is conditional: `evaluateNightly` runs only when nightly evidence is supplied (`src/farmbench/validity/gates.ts:537-539`) and V11 is not in `MANDATORY_GATE_IDS` (`:287-298`) |
| Finding workflow | no | no | no | No validity finding action or inbox entry exists |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The nightly report is CLI-only. `runNightly` (`scripts/validity-gates.ts:171-272`) prints the scope, `blocked`, `reportHash`, failure arrays and the artifact; the only persistent copy is `dist/nightly-report.json` written with `--out` from the release workflow (`scripts/release.ts:171-181`).
- Nothing serves `dist/` artifacts: the Elysia routes cover runs, seasons, jobs, sessions and config (`src/_elysia/app/src/routes/`), and no route reads the nightly artifact.
- The Jobs surface cannot show it: `JobKind` is `'run' | 'season'` (`src/_elysia/app/src/protocol.ts:403`) and `JobView` carries `argvSummary`, `lastLogLine` and a day/phase progress (`:412-430`), so a nightly run would appear as an opaque log at best.
- `--require-minimums` is not the default: a probe that only lowers sample counts leaves `blocked` false unless the flag is passed. The release step passes it (`release.ts:178`), so the probe card must show both the counts and the flag state or it teaches the wrong lesson.
- V11 is optional in the release report: a nightly artifact can be absent from the V1-V9 results while the separate release step still gates. That split is invisible to a player and makes "did the report reach the decision?" unanswerable from the dashboard.
- `release.json` records `nightly.blocked` as `nightly['blocked'] ?? true` (`release.ts:511`), so a missing artifact is recorded as blocked - honest for the file, but it means the artifact panel's "none" case is real.
- No probe, artifact consumer list, wiring panel or finding exists.

## Proposed UX

- **Integrity desk -> Nightly tab, Nightly card:** master seed (operator-visible, with a note that it is not the season seed), "20,000 examples", "2 driver samples", a `blocked` chip with icon + text (Blocked / Passed / Not run), the seed-set hash (copyable) and last run time.
- **Failure groups:** four collapsible rows - Examples, Metamorphic, Exploit, Drivers - each with a count and its entries, and an explicit "none recorded" when the group ran empty. A group that did not execute says "not run", never "0 failures".
- **Artifact panel:** content hash, what it contains (report + reportHash + schema), and a consumer list - "release workflow (dist/release.json)" or "none" in amber. "None" is presented as a finding, not a blank.
- **Wiring panel:** one line, driven by data: "Release runs the nightly gate" or "Release only checks that `validity:gates` exists" - never a generic checkmark.
- **Regression probe card:** choose "lower examples to 100" or "tamper a driver sample", show the expectation ("blocked flips true and exit is nonzero"), the minimum counts beside the values, and what a pass would mean ("a finding"). A persistent banner offers Restore.
- **Release result list:** every release step with its exit code, the nightly entry present or explicitly absent, and the V11 row if the report carried it.
- **Empty state:** "No nightly report yet. Run the gate with a master seed to produce one."
- Primary flow: (1) notice the card; (2) open one failure group; (3) probe a lowered count and confirm `blocked` and a nonzero exit; (4) check the artifact and the wiring; (5) attempt release and find the nightly entry; (6) restore and file a finding if a blocked nightly never reached the release decision.

## Data and server needs

- Add `GET /api/validity/nightly` returning a `NightlyView` projected server-side from the nightly artifact: `{ masterSeed, examples, driverSamples, blocked, seedSetHash, reportHash, groups: { id, count, entries }[], artifact: { hash, consumers }, wiring: 'runs' | 'script-only' | 'absent', lastRunAt }`. Never re-derive `blocked` in Elysia.
- Add `GET /api/validity/release-result` (or include it in the release job view) that lists each `RELEASE_COMMANDS` step with its exit code and whether the nightly entry was consulted.
- Probe routes (`POST /api/validity/nightly/probe`, `DELETE .../probe`) operate on a server-side copy and return the expected and observed `blocked` plus exit code; restore is one call.
- Extend `JobView` or `JobProgressView` (`protocol.ts:412-430`) with validity fields - `blocked`, `seedSetHash`, sample counts - so an automated nightly cannot be reviewed as a log line only.
- Findings post as `InboxEntryView` entries carrying the group id or artifact hash; the master seed and any run seeds stay server-side or operator-only.

## Accessibility

- Keyboard path through the failure groups and probe dialog; focus returns to the originating group after restore.
- Passed, blocked, not-run and probe states use icon + text, never color alone.
- Counts use tabular figures; seed-set and artifact hashes are monospace and copyable.
- Reduced motion: no pulsing on a blocked state - the state change is textual and immediate.
- "Nightly harness", "driver sample", "metamorphic" and "seed-set hash" get first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** a nightly harness samples a seeded set; a blocking report has named failure groups; a release result is a list of gate entries.
- **Likely misconception:** "The nightly report was printed, so it was reviewed." Printing is not gating; it must be a blocking entry the release result actually consults.
- **First success:** open one blocked nightly report, see its failure groups, and find the nightly entry in the release result.
- **Teaching order:** samples -> blocked -> groups -> artifact -> wiring -> regression probe.
- **Safe practice:** the probe lowers samples or tampers with a driver on a copy; restore is one action.

## Usability risks

- **A green nightly badge hides `blocked: true`** - prevention: the badge is driven by `blocked`, and the groups stay expandable; recovery: open the report.
- **The artifact is dead code** - prevention: the artifact panel lists its consumers or says "none"; recovery: file a finding.
- **A metadata check is mistaken for execution** - prevention: the wiring panel distinguishes "runs" from "checks a script exists"; recovery: file a finding.
- **A lowered-count probe does not flip `blocked` and is read as a gate bug** - prevention: show the `--require-minimums` flag beside the counts; recovery: rerun the probe with it and compare.

## Emotional experience and pacing

- **Before:** skepticism - a nightly log is easy to trust and easy to ignore.
- **During:** diligence, with watchful satisfaction as each failure group is opened.
- **After:** confidence when the gate is wired and blocking; concern when it was only printed.
- **Peak and ending:** the peak is the regression probe actually holding a release; the ending is a wired nightly gate or a filed finding.

## Juice and feedback moments

- **Nightly gate passes** (level 1): the card settles with its seed-set hash; reduced motion: instant settle; sound: none.
- **A regression blocks** (level 2): a calm amber card with the failure groups; reduced motion: static card; sound: one low note, opt-in.
- **Release held by the nightly gate** (level 3): a static stamp on the release result entry; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see the nightly gate, or only operators?
- How many examples and driver samples are enough to trust a night?
- Should the nightly block every release, or only releases whose season it covers?
- How do we present a flaky nightly without letting "it usually passes" become the norm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The nightly card shows the master seed, example count and driver samples actually executed.
- [ ] The blocking report shows `blocked`, each failure group and the seed-set hash.
- [ ] A regression probe flips `blocked` and produces a nonzero exit, with the minimum-count flag visible.
- [ ] The nightly artifact has a consumer, or its absence is shown as a finding.
- [ ] The release workflow runs the nightly gate and lists it as a blocking entry.

## Core dependencies (out of scope)

- The nightly harness, its sample counts and the nightly artifact builder are validity authority.
- Validity gate evaluation and the release workflow decide publication; the UI displays the result.
- Baseline regression evidence is engine/validity authority; the UI shows whether it reached V1-V9.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The nightly report is CLI-only. `runNightly` (`scripts/validity-gates.ts:171-272`) prints the scope, `blocked`, `reportHash`, failure arrays and the artifact; the only persistent copy is `dist/nightly-report.json` written with `--out` from the release workflow (`scripts/release.ts:171-181`).
  - Nothing serves `dist/` artifacts: the Elysia routes cover runs, seasons, jobs, sessions and config (`src/_elysia/app/src/routes/`), and no route reads the nightly artifact.
  - The Jobs surface cannot show it: `JobKind` is `'run' | 'season'` (`src/_elysia/app/src/protocol.ts:403`) and `JobView` carries `argvSummary`, `lastLogLine` and a day/phase progress (`:412-430`), so a nightly run would appear as an opaque log at best.
  - `--require-minimums` is not the default: a probe that only lowers sample counts leaves `blocked` false unless the flag is passed. The release step passes it (`release.ts:178`), so the probe card must show both the counts and the flag state or it teaches the wrong lesson.
  - V11 is optional in the release report: a nightly artifact can be absent from the V1-V9 results while the separate release step still gates. That split is invisible to a player and makes "did the report reach the decision?" unanswerable from the dashboard.
  - `release.json` records `nightly.blocked` as `nightly['blocked'] ?? true` (`release.ts:511`), so a missing artifact is recorded as blocked - honest for the file, but it means the artifact panel's "none" case is real.
  - No probe, artifact consumer list, wiring panel or finding exists.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
