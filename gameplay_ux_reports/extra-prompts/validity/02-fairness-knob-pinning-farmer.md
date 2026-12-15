# Fairness-knob pinning - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a real fairness record: eleven fields per model, five of them run knobs, evaluated for cross-model equality, non-null pinning, seed-set commitment and recomputed inspection/stance (`gates.ts:51-64`, `:684-807`), and the release panel shows a V1 row with an honest "not published" reason (`release-evidence.ts:19-27`); but no fairness card, knob inventory, coverage count, pinned value, evidence record or probe exists in the dashboard, the run manifest exposes only four of the knobs (`RunDetail.tsx:277-304`, `protocol.ts:187-196`), and the V1 row is always `not-evaluated` because the release route never attaches a release report (`runs.ts:695-703`).

## What the prompt asks for

- **See the whole knob surface:** every knob that changes an observation in a seed-1 season - prices, rules, catalog and calibration - in one inventory.
- **Match knobs to evidence:** each observing knob has a pinned value in the fairness record, or an honest "unpinned" state.
- **Make coverage countable:** "18 observing knobs: 16 pinned, 2 unpinned" rather than a prose claim.
- **Prove fail-closed:** drop one evidence section in a labelled probe and watch publication be denied, not merely warned.
- **Read exact values:** the pinned value is the engine's value, copyable, with its unit and source - never a rounded UI estimate.
- **Leave a trail:** a restored record passes again, and any gap becomes a finding attached to the run.
- Surfaces: the Integrity desk's Fairness card, the run report's Fairness evidence section, and the fairness gate row on the release panel; Manual gets brief validity forms; the AI cockpit's job detail gets the observation-knob list and evidence-record state.
- Controls: family chips with counts, a knob drawer that copies the exact value with its section id, and a probe that is a separate labelled control from Publish.
- Defaults: the pinned value is shown at full engine precision with its unit, the filter defaults to all families, and coverage always runs over the full inventory, not just visible rows.
- Feedback: coverage and unpinned ids are visible before a publish attempt; a denial names the missing section and unpinned knobs; a pass shows the record reference beside the seal.
- Advisory is not green: an advisory record is labelled "advisory - does not gate" with an icon, never a passing check.
- Honest unavailable: a knob value the engine does not expose says "unavailable from this run" with the reason, never a blank or a UI guess.
- Never hide a knob with no evidence section, a section with no knob, or a record that is advisory rather than enforced.
- Accessibility: keyboard path through the table, drawer and probe dialog with focus return; states as icon plus text; tabular copyable ids, hashes and values; reduced motion; first-use explainers; 360 px knob cards; the probe banner is a persistent live region.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Whole observing-knob inventory | no | no | no | Only global config rows (observability, perturbation, stance) in Settings (`SettingsScreen.tsx:92-99`) and four run knobs plus catalog and state hash in the run Manifest card (`RunDetail.tsx:277-304`) |
| Every observing knob pinned or honestly unpinned | no | no | no | `FairnessModelEvidence` carries the eleven fields (`gates.ts:51-64`) but no route projects it; the release drawer says the pin list is not published (`release-panel.tsx:123-133`, `release-evidence.ts:19-27`) |
| Countable coverage summary | no | no | no | No coverage count exists; `evaluateFairness` computes `knobsPresent` internally (`gates.ts:720-731`) and returns only a prose evidence string (`:801-806`) |
| Fail-closed probe with denial | no | no | no | No probe control in the dashboard; the probe family card covers dry-run, replay, alias, phase-lock, batch and gate only (`integrity-plan.ts:330-371`) |
| Exact pinned values, copyable with unit and source | no | no | no | No fairness value is rendered anywhere; the manifest shows values without a pin source (`RunDetail.tsx:277-304`) |
| Restored record passes again; gap becomes a finding | no | no | no | Findings exist for NAV, cash and duplicate ids (`integrity-plan.ts:633-677`) but no fairness finding or record restore |
| Fairness card in the Integrity desk | no | no | no | The desk renders the probe families, advisory ledger, divergence, conservation and findings cards (`integrity-desk.tsx:852-1227`) |
| Fairness evidence in the run report | no | no | no | `EvidenceCard` renders validity rows, completeness, V9 security, baselines and catalog provenance only (`evidence-card.tsx:725-810`) |
| Fairness gate row on the release panel | partial | partial | no | V1 row with state and "1 evidence item not published" (`release-panel.tsx:59-64`); drawer entry names the missing pin list and seed-set hash (`release-evidence.ts:19-27`); the row is always not-evaluated (`validity-summary.ts:551-561`) |
| Family filter with counts | no | no | no | No fairness table exists to filter |
| Probe banner persists until restored | no | no | no | No probe state exists |
| Denial names the missing fairness section | partial | no | no | The generic missing-gate banner names V1 only (`release-panel.tsx:160-174`); no section or unpinned knob is named |
| Advisory record never shown as a pass | no | no | no | No advisory concept is surfaced for fairness; V1 is either unevaluated or pass/fail from a report |
| Manual validity forms | no | no | no | The only path is the CLI `validity:gates` (`scripts/validity-gates.ts:1-100`) |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **No fairness projection at all.** The engine record (`gates.ts:51-64`), the evaluator (`:684-807`), the settings assertion (`disclosure.ts:236-276`) and the manifest recomputation (`evidence.ts:184-224`) never reach a dashboard route; the release drawer is the only place the word appears (`release-evidence.ts:19-27`).
- **V1 cannot be decided in the dashboard.** With no release report passed to `buildValidityRelease` (`runs.ts:695-703`), the V1 row is always `not-evaluated` regardless of the evidence file (`validity-summary.ts:545-570`).
- **The knob surface is split and incomplete.** The Manifest card shows ruleset, difficulty, observability and perturbation (`RunDetail.tsx:277-304`); stance and inspection probability appear nowhere, and the seed-set hash is absent (`protocol.ts:187-196`).
- **No coverage count or unpinned ids.** The gate's evidence string is the only summary and it is not projected (`gates.ts:801-806`); a player cannot see "16 pinned, 2 unpinned (K-14, K-31)".
- **Pinned does not always mean verified.** `knobsSet` only checks non-null (`gates.ts:720-731`) and the cross-model comparison checks equality (`:699-712`); the verifier recomputes only `seedSetHash`, `inspectionProbability` and `stance` (`:760-790`, `evidence.ts:184-224`). Difficulty, observability and perturbation can be pinned to a wrong value as long as every model agrees, so the UI must say "pinned, not independently verified" for those.
- **Hashes cannot be decomposed by the UI.** The record's fields are hashes plus run knobs (`gates.ts:51-64`); mapping a knob family (prices, catalog, calibration) to a hash is engine-owned, and a UI that guessed would be inventing evidence.
- **No probe or restore.** The fail-closed story cannot be experienced; the CLI has no fairness probe either.
- **No advisory state.** A fairness record is either enforced through V1 or absent; the UI has no "advisory - does not gate" badge because no advisory record exists.
- **No fairness finding.** The finding ledger (`integrity-plan.ts:621-761`) could pin a fairness gap but no producer creates one.
- **No Compare of two fairness records.** The expert stage of the prompt has no surface.
- **No glossary.** Knob, pinned, advisory and coverage are not in the glossary (`glossary.ts:963-1002`).

## Proposed UX

- **Fairness card in the Integrity desk:** a coverage headline - "18 observing knobs: 16 pinned, 2 unpinned (K-14, K-31)" - with every unpinned id listed in full, never a percentage alone. Family chips (Prices, Rules, Catalog, Calibration) carry counts and never hide the total.
- **Knob table:** one row per knob leading with what it changes ("grain sale price"), then the observation field it feeds, the pinned value with unit, the evidence section, and a state chip (`pinned`, `pinned - not verified`, `unpinned`, `not applicable`, `advisory`).
- **Knob drawer:** the exact engine value at full precision with unit, the section id that pins it, the run that produced it, and Copy. A sentence says where it enters the observation. A rounded UI value is never shown in place of the exact one.
- **Provenance honesty:** a legend line - "Inspection and stance are recomputed from the manifest; difficulty, observability and perturbation are pinned by agreement only." That is the current engine truth (`gates.ts:760-790`) and it prevents a green row from overclaiming.
- **Labelled probe:** a separate control from Publish - "Test: drop one evidence section" - defaulting to the section with the fewest pinned knobs. A persistent banner stays until restored: "Test probe active: section 'calibration' removed. Publication will be denied." Restore is one action.
- **Publish attempt:** the button returns an in-place denial naming the missing section and unpinned knob ids with links to their rows, or a pass showing the fairness record reference beside the seal.
- **Advisory badge:** if a record is ever advisory, it reads "advisory - does not gate" with an icon on every surface, and its state is never styled as pass.
- **Fairness evidence section in the run report:** coverage, record hash, creation run, pinned/unpinned counts, probe history and the verifier states.
- **V1 hand-off:** the release panel's V1 row links to this card instead of only listing a not-published item.
- **Primary flow:** open the fairness card -> read coverage -> filter a family -> inspect one knob -> copy its value -> run coverage -> drop a section -> attempt publication -> read the denial -> restore -> re-run -> read the pass or file the finding.

## Data and server needs

- A `FairnessView` projection built from `ValidityEvidence.v1` (`gates.ts:226-232`): models with all eleven fields, per-knob family, observation field, exact value, unit, evidence section, state and source run; coverage totals; the record hash; and an advisory flag.
- The release route must read the stored release report and pass it to `buildValidityRelease(summary, release)` (`runs.ts:695-703`) so V1 can be pass or fail instead of always not-evaluated.
- Verifier detail per field: recomputed (seed-set hash, inspection probability, stance) versus pinned-only (difficulty, observability, perturbation), from `FairnessRecomputation` (`gates.ts:74-85`) - the UI must not infer it.
- Exact values must come from the engine evidence record; the UI must never parse a hash or reconstruct a knob from the manifest (`protocol.ts:187-196`).
- A probe endpoint scoped to practice runs returning a labelled simulated state; a restore action; and a fairness finding attached to the run through the existing ledger (`integrity-plan.ts:743-775`).
- A two-record compare route for the expert stage, reusing the same projection.

## Accessibility

- The knob table is keyboard-navigable; the drawer traps focus, closes on Escape and returns focus to the originating row.
- Pinned, unpinned, advisory and probe states are icon plus text, never colour alone; the probe banner is a persistent live region.
- Knob ids, hashes and values use tabular figures and are copyable; long hashes wrap visually but copy in full.
- Reduced motion: no count-up on the coverage summary; the final numbers appear directly.
- "Knob", "pinned", "advisory" and "coverage" have first-use explainers and enter the glossary.
- At 360 px the table becomes knob cards and long hashes wrap; no horizontal scroll.
- Axe: with the probe active and the denial shown, no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** a model sees an observation built from world state, and two models can only be compared fairly if they saw the same knob values.
- **Likely misconception:** "The fairness section exists, so fairness is proven." A section can be prose or partial; coverage must compare the inventory against pinned values.
- **First success:** open one knob, see its exact value, and follow it to the evidence section that pins it.
- **Teaching order:** what a knob is -> the inventory -> a pinned value -> coverage -> the fail-closed probe.
- **Safe practice:** the probe is a labelled test on a practice run; restore is one action and nothing real is published.

## Usability risks

- **A green "fairness: pass" hides unpinned knobs** - prevention: the summary always expands to rows and lists unpinned ids; recovery: the denial links each missing section.
- **An advisory record is read as an enforced gate** - prevention: the "advisory - does not gate" label with an icon on every surface; recovery: file a finding against the record.
- **A rounded UI value is mistaken for the pinned value** - prevention: exact engine digits, unit and source in the row; recovery: copy from the evidence record.
- **A probe is left active and mistaken for a real failure** - prevention: a persistent probe banner and a distinct probe state on affected rows; recovery: restore in one action.
- **A disabled Check-coverage button with no reason** - prevention: it runs over the full inventory even while a filter is active, and its label says so; recovery: the summary lists the unpinned ids.
- **A pinned-but-unverified knob is read as verified** - prevention: the state chip says "pinned - not verified" and the legend explains why; recovery: treat it as a finding, not a pass.

## Emotional experience and pacing

- **Before:** healthy skepticism - the fairness badge is a claim until you open it.
- **During:** diligence, with the satisfaction of watching the pinned count climb as knobs match.
- **After:** confidence if coverage is complete; focused concern and a clear finding if not.
- **Peak and ending:** the peak is the denied publication proving the gate is real; the ending is a restored, fully pinned record or a filed finding.

## Juice and feedback moments

- **A knob row pins** (level 1): the row settles with its exact value and section id; reduced motion: instant settle; sound: none.
- **Coverage gap or denied publication** (level 2): a calm amber card listing the unpinned ids, no shake; reduced motion: static card; sound: one low note, opt-in.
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
- [ ] An advisory fairness record is labelled as advisory and never rendered as a passing gate.
- [ ] The labelled probe can be restored in one action and the restored state is visible.
- [ ] No fairness value shown in the UI is computed by the UI; every value comes from the engine's evidence record.
- [ ] Knob rows lead with what the knob changes; knob ids live in the drawer, not the row label.
- [ ] The coverage summary is countable and lists every unpinned id, never just a percentage.
- [ ] An advisory record is labelled "advisory - does not gate" on every surface it appears.
- [ ] The probe banner persists until restored, and one action restores the real state visibly.
- [ ] A knob that is pinned by agreement but not independently recomputed says so.
- [ ] At 360 px there is no horizontal overflow, and axe is clean with the probe active and the denial shown.

## Core dependencies (out of scope)

- The `FairnessModelEvidence` record shape and the set of knobs it pins are validity and engine authority (`gates.ts:51-64`).
- Observation construction decides which knobs affect what a model sees; the UI displays that mapping rather than inferring it (`gates.ts:684-739`).
- Fail-closed enforcement of a missing evidence section happens in the publication gate (`publish-gate.ts:76-120`); the UI displays the verdict and its reasons.
- Independent recomputation of difficulty, observability and perturbation is an engine verifier change (`gates.ts:760-790`); until then the UI can only label the gap.
