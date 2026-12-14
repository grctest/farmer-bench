# Fairness-knob pinning - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - V1 compares eleven pinned values across models and fails closed when a knob is unset or diverges (`gates.ts:653-743`), and four run-level knobs appear in the run manifest card (`RunDetail.tsx:261-270`), but no fairness surface exists: no coverage count, pinned/unpinned split, knob drawer, evidence record or probe, and the word "fairness" appears nowhere in `src/_astro/src`.

## What the prompt asks for

- Every knob that changes an observation in a seed-1 season - prices, rules, catalog and calibration - in one inventory.
- Each observing knob has a pinned value in the fairness record, or an honest "unpinned" state.
- Coverage is countable: "18 observing knobs: 16 pinned, 2 unpinned", not a prose claim.
- A labelled probe drops one evidence section and publication is denied, not merely warned.
- The pinned value is the engine's exact value, copyable, with unit and source - never a rounded UI estimate.
- A restored record passes again, and any gap becomes a finding attached to the run.
- Surfaces: the Integrity desk's Fairness card, the run report's Fairness evidence section and the fairness gate row on the release panel; brief Manual validity forms; brief AI job detail with the observation-knob list and evidence-record state.
- Fairness card: coverage count, pinned/unpinned split and any advisory badge.
- Knob row: id, family, what it changes, observation field, pinned value or "unavailable", evidence section and state (pinned / unpinned / not applicable / advisory).
- Knob drawer: the exact value with units, where it enters the observation, the pinning section and the run that produced it.
- Coverage summary: total, pinned count and unpinned ids in full - never just a percentage.
- Probe banner persists across the desk: "Test probe active: section 'calibration' removed. Publication will be denied."
- Evidence record viewer: key/value rows for every pinned knob, copyable, with the record's own hash and creation run.
- Denial banner: "Publication blocked: fairness evidence is missing 'calibration' and 2 knobs are unpinned", with links to each row.
- Empty state: "No fairness record for this run. Finish a seed-1 season to assemble one."
- Advisory is not green: labelled "advisory - does not gate" with an icon, never a passing check.
- Honest unavailable: "unavailable from this run" with the reason, never blank or a UI guess.
- Never hide a knob with no section, a section with no knob, or a record that is advisory rather than enforced.
- Progression: present/missing, then the coverage table and knob drawer after a first seed-1 season, then the probe and finding workflow, then side-by-side records.
- Recovery: a blocked publication highlights affected rows; an unpinned knob stays visible; an advisory record is a finding, not a retry; a leftover probe is restored from its banner; every denial keeps the run, evidence and probe history.
- Automation may assemble the record but a human decides to publish, and a job view shows the seed, knob count and advisory state.
- Accessibility: keyboard path through table, drawer and probe dialog; states icon + text; tabular copyable ids and values; long hashes wrap visually but copy in full; no count-up under reduced motion; "knob", "pinned", "advisory" and "coverage" explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fairness coverage count and split | no | no | no | `evaluateFairness` computes pass/fail (`gates.ts:728-742`) but no count is projected; the report summary has no fairness row (`validity-summary.ts:141-147`) |
| Knob inventory with observation field | no | no | no | `FairnessModelEvidence` names eleven fields (`gates.ts:51-64`); no surface maps them to what a model sees |
| Exact pinned value with unit and source | no | partial | partial | Manifest card shows difficulty, observability and perturbation (`RunDetail.tsx:261-270`, `redact.ts:105-124`); provenance may list stance, inspection probability and the others flat (`evidence-card.tsx:100-109`, `redact.ts:21-40`) |
| Pinned / unpinned / not applicable state | no | no | no | `knobsSet` treats null as unset (`gates.ts:688-699`), but no state is exposed |
| Coverage check action | no | no | no | `assertFairnessSettings` throws on divergence (`disclosure.ts:223-251`); no route or form calls it for display |
| Labelled probe / drop a section | no | no | no | No probe concept in the client or server |
| Denial naming the fairness section | no | no | no | The V1 evidence string exists (`gates.ts:739-742`) but is only printed by the CLI (`cli.ts:276-310`) |
| Advisory record labelled | no | no | no | V1 is a boolean pass; no advisory fairness model exists (`gates.ts:44-64`) |
| Evidence record viewer with hash | no | no | no | The record is an input JSON to the CLI (`publish-gate.ts:52-60`); no artifact is stored with the run |
| Compare two fairness records | no | no | no | Compare draws NAV/cash only (`CompareScreen.tsx:122-186`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No fairness surface at all. The Integrity desk audits record links, NAV residual, duplicates, collateral, insurance and futures (`integrity-desk.tsx:190-273`); it has no fairness card, and "fairness" has zero matches in `src/_astro/src`.
- V1 never reaches the run report. `buildValiditySummary` emits five rows - manifest, archive, ranking, outcome, provenance (`validity-summary.ts:138-153`) - so the fairness gate's pass state and its evidence string (`gates.ts:739-742`) are invisible.
- Four knobs are visible but unlabelled as pinned: difficulty, observability level and perturbation profile in the manifest card (`RunDetail.tsx:261-270`), plus ruleset. Stance and inspection probability are missing there even though provenance knows them (`redact.ts:21-40`).
- Provenance values are flat key/values with no unit, no knob id, no observation field and no pinned/unpinned state (`evidence-card.tsx:100-109`).
- No coverage summary exists; nothing lists unpinned ids, so the "section exists so fairness is proven" misconception stands.
- No knob inventory mapping: the app cannot say which knob feeds which observation field because that mapping is engine-side.
- No probe, no denial banner, no advisory label, no evidence record viewer, no side-by-side record compare.
- The config screen exposes global stance, perturbation and observability (`redact.ts:42-63`), which can look like per-run pinning but is not.

## Proposed UX

- **Fairness card in the Integrity desk.** Header "Fairness · V1" with a large countable summary - "16 of 18 pinned" - a split bar, and an advisory badge only when the record is advisory. A "Show unpinned only" toggle filters rows but the total stays visible.
- **Knob table.** Grouped by family (prices, rules, catalog, calibration) with filter chips. Columns: knob id, family, what it changes, observation field, pinned value, section, state. The pinned value is tabular, exact, with its unit and a source tooltip.
- **Knob drawer.** One row expands at a time: the exact value with a Copy button, where it enters the observation, the evidence section that pins it, the run that produced it, and the record hash.
- **Coverage action.** "Check coverage" re-runs the comparison over the full inventory and returns "18 observing knobs: 16 pinned, 2 unpinned - K-14, K-17", with per-row match marks.
- **Probe banner.** "Test probe active: section 'calibration' removed. Publication will be denied." Persistent across the desk, with Restore.
- **Denial banner.** In the release panel (see the publication-gate report): "Publication blocked: fairness evidence is missing 'calibration' and 2 knobs are unpinned", each id linking to its row.
- **Evidence record viewer.** A collapsible card of key/value rows for every pinned knob, the record hash and the creation run, all copyable.
- **Empty state.** "No fairness record for this run. Finish a seed-1 season to assemble one."
- **Expert compare.** Two records side by side, knob by knob, highlighting divergences; no combined verdict.

Primary flow: Integrity → Fairness card → read the count → filter to unpinned → inspect a knob → compare with its section → check coverage → probe → attempt publication → read the denial → restore → check coverage again → record complete.

## Data and server needs

- Persist the assembled `FairnessModelEvidence` record with the run and expose it through `GET /api/runs/:runRef/fairness` or a `fairness` block in `RunReportView` (`protocol.ts:262-268`).
- Expose the engine's knob-to-observation mapping; the UI must display it, never infer it.
- Add the per-knob state (`pinned`, `unpinned`, `not applicable`, `advisory`), the exact value with unit and the pinning section id.
- Add a `POST /api/runs/:runRef/fairness/probe` restricted to unranked runs, returning a simulated record state and never persisting it into real evidence.
- Extend `ValidityGateRowView` (`protocol.ts:244-253`) with the fairness section id and the exact gate evidence string.
- Carry an advisory flag if the validity authority ever allows an advisory fairness record; today the `authority` evidence has advisory classes (`gates.ts:215-229`) but fairness does not.
- Keep knob ids, values and hashes in the redacted payload; they are not seeds.

## Accessibility

- Keyboard path through the coverage table, the knob drawer and the probe dialog; focus returns to the originating row on close.
- Pinned, unpinned, advisory and probe states are icon + text, never colour alone.
- Knob ids, hashes and values use tabular figures and are copyable; long hashes wrap visually but copy in full.
- Reduced motion: no count-up on the coverage summary; final numbers appear directly (`global.css:215-227`).
- "Knob", "pinned", "advisory" and "coverage" get a first-use explanation and glossary entries (`glossary.ts:18`).

## Player mental model and learnability

- **Prerequisites:** a model sees an observation built from world state, and two models can only be compared fairly if they saw the same knob values.
- **Likely misconception:** "The fairness section exists, so fairness is proven." A section can be prose or partial; coverage must compare the inventory against pinned values.
- **First success:** open one knob, see its exact value and follow it to the section that pins it.
- **Teaching order:** what a knob is → the inventory → a pinned value → coverage → the fail-closed probe.
- **Safe practice:** the probe is a labelled test on a practice run, restore is one action, and nothing real is published.

## Usability risks

- **A green "fairness: pass" hides unpinned knobs** - prevention: the summary always expands to rows and lists unpinned ids; recovery: the denial links each missing section.
- **An advisory record is read as an enforced gate** - prevention: an "advisory - does not gate" label with an icon on every surface; recovery: file a finding against the record.
- **A rounded UI value is mistaken for the pinned value** - prevention: show the exact engine value with units and source, and mark estimates; recovery: copy from the evidence record.
- **A probe is left active and mistaken for a real failure** - prevention: a persistent probe banner and a distinct probe state on affected rows; recovery: restore in one action.

## Emotional experience and pacing

- **Before:** healthy skepticism - the fairness badge is a claim until opened.
- **During:** diligence, with the small satisfaction of watching the pinned count climb as rows match.
- **After:** confidence if coverage is complete; focused concern and a clear finding if not.
- **Peak and ending:** the denied publication proves the gate is real; the ending is a restored, fully pinned record or a filed finding.

## Juice and feedback moments

- **A knob row pins** (level 1): the row settles with its exact value and section id; reduced motion: instant settle; sound: none.
- **Coverage gap or denied publication** (level 2): a calm amber card listing the unpinned ids; reduced motion: static card; sound: one low note, opt-in.
- **Fairness record complete and released** (level 3, milestone): a static seal with the record reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should a student ever see the knob inventory, or is it operator-only?
- When a system is off for a season, is its knob "not applicable" or "unpinned" - and who decides?
- How should very long pinned values (hashes, decimal prices) be shown without losing exactness?
- Can an advisory fairness record ever publish, and if so, what warning must accompany the score?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The coverage table lists every observing knob with its exact pinned value or an honest unavailable state.
- [ ] An unpinned knob visibly blocks publication and the denial names the missing section.
- [ ] An advisory fairness record is labelled advisory and never rendered as a passing gate.
- [ ] The labelled probe can be restored in one action and the restored state is visible.
- [ ] No fairness value shown in the UI is computed by the UI; every value comes from the engine's evidence record.

## Core dependencies (out of scope)

- The `FairnessModelEvidence` record shape and the set of knobs it pins are validity/engine authority (`gates.ts:44-64`).
- Observation construction decides which knobs affect what a model sees; the UI displays that mapping rather than inferring it.
- Fail-closed enforcement of a missing evidence section happens in the publication gate (`publish-gate.ts:47-127`); the UI displays the verdict and its reasons.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No fairness surface at all. The Integrity desk audits record links, NAV residual, duplicates, collateral, insurance and futures (`integrity-desk.tsx:190-273`); it has no fairness card, and "fairness" has zero matches in `src/_astro/src`.
  - V1 never reaches the run report. `buildValiditySummary` emits five rows - manifest, archive, ranking, outcome, provenance (`validity-summary.ts:138-153`) - so the fairness gate's pass state and its evidence string (`gates.ts:739-742`) are invisible.
  - Four knobs are visible but unlabelled as pinned: difficulty, observability level and perturbation profile in the manifest card (`RunDetail.tsx:261-270`), plus ruleset. Stance and inspection probability are missing there even though provenance knows them (`redact.ts:21-40`).
  - Provenance values are flat key/values with no unit, no knob id, no observation field and no pinned/unpinned state (`evidence-card.tsx:100-109`).
  - No coverage summary exists; nothing lists unpinned ids, so the "section exists so fairness is proven" misconception stands.
  - No knob inventory mapping: the app cannot say which knob feeds which observation field because that mapping is engine-side.
  - No probe, no denial banner, no advisory label, no evidence record viewer, no side-by-side record compare.
  - The config screen exposes global stance, perturbation and observability (`redact.ts:42-63`), which can look like per-run pinning but is not.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
