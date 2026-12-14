# Publication gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/01-publication-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the gate evaluator is complete and fails closed with named gate ids (`gates.ts:438-568`, `publish-gate.ts:76-92`), and the run report renders a validity summary (`evidence-card.tsx:52-98`), but that summary has only five run-record rows (`validity-summary.ts:138-153`); there is no release panel, gate table, verifier drawer, denial banner or probe anywhere in the dashboard, and publishing is a CLI dry run (`cli.ts:276-310`).

## What the prompt asks for

- See which checks exist, which are independent and which are self-attested.
- Evidence is assembled from a real finished season - a fixed seed run - not a hand-written report.
- Watch an independent verifier result be injected, not assumed.
- Deliberately remove one verifier result and see whether publication is actually withheld.
- The aggregate report says exactly why publication is denied.
- The attempt genuinely fails closed through the player-visible path.
- Surfaces: the Runs page release panel, the Compare view, the Integrity desk and the run report's gate section; brief Manual forms; brief AI run detail with gate ids and verifier states.
- Gate rows carry an id, a state (pass / fail / missing verifier / self-attested) and evidence.
- Expanding a gate shows what it checks, who verifies it and what would make it fail.
- The gate table shows id, name, state, evidence link and a one-line consequence; the verifier drawer shows who verifies and the current result.
- The evidence viewer lists artifacts with their source: produced by the run or supplied by hand.
- The denial banner carries the aggregate reason and the list of missing gates - never a bare "cannot publish".
- Empty state: "No run selected. Finish a run to assemble its release evidence."
- Before a publish attempt the table states what is missing; after it, either a published seal with the run reference or a denial with missing ids.
- Self-attested gates and hand-supplied artifacts are marked; a cosmetic gate, an absent verifier or an aggregate that does not match its rows is never hidden.
- Progression: published/unpublished state, then gate ids and evidence, then the missing-verifier probe as a trust exercise.
- Every denial keeps the run and its evidence intact.
- Accessibility: keyboard path through the table and drawers, icon + text states, tabular copyable ids, static seal under reduced motion, plain copy for verifier, gate and aggregate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate table with ids and states | no | no | partial | The run report renders a five-row summary (manifest, archive, ranking, outcome, provenance) from `buildValiditySummary` (`validity-summary.ts:138-153`); V1-V13 never reach the UI |
| Expand a gate to verifier and evidence | no | no | partial | Rows carry only a `detail` string (`evidence-card.tsx:74-91`); no verifier name or evidence link |
| Assemble evidence from a finished run | no | no | no | Evidence is a JSON file passed to the CLI (`publish-gate.ts:52-60`); `scripts/validity-gates.ts` collects it in CI (`package.json:43`) |
| Missing-verifier state | no | no | no | Declared in the view type (`protocol.ts:244-253`) but never produced; gates do fail closed without verifiers (`gates.ts:557-558`) |
| Deliberate probe / null a verifier | no | no | no | No probe concept exists in the client or the server routes |
| Publish attempt with denial reason | no | partial | partial | `validity`/`publish` are CLI commands that print a reason (`cli.ts:276-310`); the UI shows a binary `Release-ready` badge (`evidence-card.tsx:41-50`) |
| Aggregate matches its rows | no | no | no | There is no aggregate beyond the five-row summary's `releaseReady` all-pass flag (`validity-summary.ts:148-152`) |
| Hand-supplied artifact labelling | no | no | no | Provenance is rendered as flat key/values (`evidence-card.tsx:100-109`) with no produced-by-run vs supplied-by-hand distinction |
| Compare view gate rows | no | no | no | Compare draws NAV/cash only (`CompareScreen.tsx:122-186`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The UI's validity vocabulary is not the gate set. `ValidityGateRowView` can express pass, fail, missing-verifier, self-attested and not-reported (`protocol.ts:244-253`), but the server only synthesizes five run-record rows (`validity-summary.ts:138-153`), and `buildValiditySummary` never receives the V1-V13 report.
- No release surface exists. The Integrity desk is a record-link audit with chain cards, NAV residual, duplicates, collateral, insurance and futures (`integrity-desk.tsx:190-273`), not a gate view; the Office tab is just a label (`office-dialog.tsx:169-174`).
- The binary release badge hides why: "Not release-ready" (`evidence-card.tsx:41-50`) names no missing gate, and the report note only says the summary reports what the run record proves (`validity-summary.ts:15-16`).
- No verifier drawer and no independent-vs-self-attested distinction. The only self-attested row is the ranking exclusion (`validity-summary.ts:68-91`).
- No evidence viewer with provenance classes, even though the report carries provenance (`protocol.ts:262-268`).
- No probe and no denial banner. The gate's strict profile (`publish-gate.ts:72-75`) and mandatory gate list (`gates.ts:286-298`) are invisible.
- The publish path is CLI-only and explicitly emits nothing (`cli.ts:294-299`).
- Conditional gates are a display trap: V10-V12 are omitted from the report when their evidence is absent (`gates.ts:534-551`), so a naive UI would hide them rather than mark them "not evaluated".
- Season reports carry totals, failures and a leaderboard only (`protocol.ts:374-381`); no gate section exists there.

## Proposed UX

- **Release panel in the run report tab.** One panel above the existing score/provenance card, not a new screen:
  - **Header:** verdict badge ("Publishable" or "Blocked"), a strict-profile chip when active, and the one-sentence reason from the gate (`publish-gate.ts:81-92`).
  - **Gate table:** one row per gate id - V1-V9 and V13 always, V10-V12 as "not evaluated in this profile" when absent - with name, state as icon + word, a one-line consequence and an expander.
  - **Expanded row:** verifier name and class (independent / self-attested / missing), the gate's evidence string, and a link to the artifact it read.
  - **Evidence viewer:** artifact rows with a provenance chip "produced by run" or "supplied by hand" and the hash.
  - **Denial banner:** calm amber, listing every missing gate id as a chip that scrolls to its row.
  - **Probe (labelled test):** pick one verifier result, null it, and a persistent banner appears - "Test probe active: V1 verifier removed. Publication will be denied." Then "Attempt publication", read the denial, and Restore in one action. The probe is only enabled for practice/unranked runs.
  - **Publish attempt:** a "Request publication" button that calls a server dry-run and returns the decision; it never emits an artifact (matching `cli.ts:294-299`).
- **Compare view:** a small gate column per side - count of passing gates and one chip for the worst state - with no combined rank.
- **Empty state:** "No run selected. Finish a run to assemble its release evidence."
- **Seal:** a static stamp with the run reference after a successful attempt, visually separate from the score, with the line "Publication is not a rank."

Primary flow: open a finished run → Release panel → read the gate table → expand V1 → follow evidence to the artifact → probe V1 → attempt publication → read the denial → restore → attempt again → read the seal.

## Data and server needs

- Add `GET /api/runs/:runRef/release` returning the gate report mapped from `ValidityReleaseReport` (`gates.ts:264-268`): id, name, pass, evidence, verifier class, and the missing mandatory ids from `missingMandatoryGateIds` (`gates.ts:431-436`).
- Add `POST /api/runs/:runRef/release/attempt` that assembles the run's evidence and calls `evaluatePublicationGate` (`publish-gate.ts:47-127`), returning `allowed`, `reason`, rows and `verifierResults` without emitting anything.
- Extend `ValidityGateRowView` (`protocol.ts:244-253`) with `verifier?: 'independent' | 'self-attested' | 'missing'`, `evidence?: string`, `artifactRef?: string` and `conditional?: boolean`.
- Persist the assembled evidence bundle beside the run so the panel can show hand-supplied vs run-produced artifacts; provenance fields already exist in `RunReportView` (`protocol.ts:262-268`).
- Add a probe field to the attempt request, clearly named, restricted to unranked runs and never persisted into real evidence.
- Expose the strict profile requirement (`STRICT_RELEASE_GATE_IDS`, `gates.ts:301-315`) so the chip is honest.
- Keep gate ids and evidence in the redacted payload; they are not seeds.

## Accessibility

- Keyboard path through the gate table, each expander and the probe dialog; focus returns to the originating row on close.
- Gate states are icon + text (pass, fail, missing verifier, self-attested), never colour alone.
- Gate ids, hashes and evidence strings are tabular and copyable; long values wrap visually but copy whole.
- Reduced motion: the seal is a static stamp with no animation (`global.css:215-227`).
- Plain copy: "verifier", "gate" and "aggregate" are explained on first use in the panel.

## Player mental model and learnability

- **Prerequisites:** the student knows a benchmark produces a score, evidence and a release, and that some checks are independent.
- **Likely misconception:** a green summary means everything passed. The gate table expands every aggregate into its rows.
- **First success:** expanding one gate and following its evidence to the artifact.
- **Teaching order:** what a gate is → evidence → verifier → aggregate → denial.
- **Safe practice:** the probe is a labelled test action on a practice run; nothing real is published and restore is one action.

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every aggregate expands to rows, and missing mandatory ids become rows; recovery: the denial lists the ids.
- **A hand-supplied artifact passes as run evidence** - prevention: provenance labels on every artifact; recovery: re-run the season.
- **A cosmetic gate is mistaken for a real one** - prevention: self-attested gates carry a distinct badge; recovery: file a finding.
- **The seal is read as a score** - prevention: publication and ranking are separated in copy; recovery: link to the run report and score.

## Emotional experience and pacing

- **Before:** healthy skepticism - the badge is a claim until opened.
- **During:** diligence - opening gates and following evidence.
- **After:** confidence if the gates hold; focused concern with a clear next step if not.
- **Peak and ending:** the failed publication attempt is the peak, because it proves the gate gates; the ending is a clean release or a filed finding.

## Juice and feedback moments

- **Gate passes** (level 1): the row ticks with its verifier id; reduced motion: static tick; sound: none.
- **Publication denied** (level 2): a calm amber banner with the missing ids; reduced motion: static; sound: one low note, opt-in.
- **Release published** (level 3, milestone): a static seal with the run reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should a student ever see the validity gate set, or only the operator?
- How much evidence is too much for a human - what is the right summary layer above the gate table?
- Should a self-attested gate be allowed to publish at all?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every gate row expands to its evidence and verifier.
- [ ] A missing independent verifier visibly blocks publication.
- [ ] A hand-supplied artifact is labelled as such.
- [ ] The aggregate report matches its gate rows, and conditional gates are marked not evaluated rather than hidden.
- [ ] The probe can be restored in one action and the restored state is visible.

## Core dependencies (out of scope)

- The V1-V13 gate definitions and verifier contracts are engine/validity authority (`gates.ts`, `production-verifiers.ts`).
- Release tooling decides publication; the UI displays the verdict and its evidence.
- Whether a probe may mutate evidence at all is a validity-policy decision; the UI only offers it on unranked runs.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The UI's validity vocabulary is not the gate set. `ValidityGateRowView` can express pass, fail, missing-verifier, self-attested and not-reported (`protocol.ts:244-253`), but the server only synthesizes five run-record rows (`validity-summary.ts:138-153`), and `buildValiditySummary` never receives the V1-V13 report.
  - No release surface exists. The Integrity desk is a record-link audit with chain cards, NAV residual, duplicates, collateral, insurance and futures (`integrity-desk.tsx:190-273`), not a gate view; the Office tab is just a label (`office-dialog.tsx:169-174`).
  - The binary release badge hides why: "Not release-ready" (`evidence-card.tsx:41-50`) names no missing gate, and the report note only says the summary reports what the run record proves (`validity-summary.ts:15-16`).
  - No verifier drawer and no independent-vs-self-attested distinction. The only self-attested row is the ranking exclusion (`validity-summary.ts:68-91`).
  - No evidence viewer with provenance classes, even though the report carries provenance (`protocol.ts:262-268`).
  - No probe and no denial banner. The gate's strict profile (`publish-gate.ts:72-75`) and mandatory gate list (`gates.ts:286-298`) are invisible.
  - The publish path is CLI-only and explicitly emits nothing (`cli.ts:294-299`).
  - Conditional gates are a display trap: V10-V12 are omitted from the report when their evidence is absent (`gates.ts:534-551`), so a naive UI would hide them rather than mark them "not evaluated".
  - Season reports carry totals, failures and a leaderboard only (`protocol.ts:374-381`); no gate section exists there.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
