# Fairness-knob pinning - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine still owns a real fairness record — eleven fields per model (seed-set, start-state, prompt, rules, tools and settings hashes plus inspection probability, stance, difficulty, observability and perturbation) with a manifest-derived recomputation for seed set, inspection and stance (`src/farmbench/validity/gates.ts:55-68`, `:79-89`, `:713-...`). The dashboard, however, only shows an honest *absence*: the release ladder has a V1 row labelled "Deterministic fairness" with a "not evaluated" state (`src/_elysia/app/src/validity-summary.ts:77-91`, `:547-572`) and an "1 evidence item not published" note (`src/_astro/src/components/play/release-panel.tsx:60-65`), and the drawer explains that the run record carries no per-knob pin list (`src/_astro/src/game/release-evidence.ts:22-27`). No coverage count, knob table, pinned value, probe or restore exists. The release route still calls `buildValidityRelease(summary)` without a stored release report (`src/_elysia/app/src/routes/runs.ts:727`), so V1 can never be decided in the dashboard. Re-audit finding: the V-gate ladder is now **V1–V13**, not V1–V9 as the old report and prompt phrasing assume.

## What the prompt asks for

- **See the whole knob surface:** every knob that changes an observation in a seed-1 season — prices, rules, catalog, calibration — in one inventory.
- **Match knobs to evidence:** each observing knob has a pinned value or an honest "unpinned" state.
- **Make coverage countable:** "18 observing knobs: 16 pinned, 2 unpinned", not a prose claim.
- **Prove fail-closed:** drop one evidence section in a labelled probe and watch publication be denied.
- **Read exact values:** full engine precision, copyable, with unit and source — never a rounded UI estimate.
- **Leave a trail:** a restored record passes again; gaps become findings attached to the run.
- **Surfaces:** Integrity desk Fairness card, run-report Fairness evidence section, release-panel fairness gate row; brief Manual validity forms and AI job observation-knob list.
- **Controls:** family chips with counts, knob drawer copying exact value with section id, probe separate from Publish.
- **Honesty:** advisory is not green; unavailable says "unavailable from this run" with a reason; never hide a knob with no section or a section with no knob.
- **Feedback:** summary and unpinned ids before a publish attempt; denial names the missing section, pass shows the record reference beside the seal.
- **Accessibility:** keyboard table/drawer/probe with focus return, icon+text states, tabular copyable values, reduced motion, first-use explainers, 360 px knob cards, persistent probe live region.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Whole observing-knob inventory | no | no | no | Only global config rows in `SettingsScreen.tsx:92-99` and four manifest knobs in `RunDetail.tsx:356-382` |
| Deterministic-fairness gate row | partial | partial | partial | V1 "Deterministic fairness" row, state and verifier chip (`validity-summary.ts:77-91`, `:97-111`, `:547-572`) |
| V1 can be decided in dashboard | no | no | no | `buildValidityRelease(summary)` is called with no release report (`runs.ts:727`); all gates become `not-evaluated` (`:579-613`) |
| Honest "not published" reason | partial | partial | no | "Fairness knob pin list and the seed-set hash ..." (`release-evidence.ts:22-27`); gate drawer shows "not published" rows (`release-panel.tsx:124-134`, `:249-268`) |
| Countable coverage summary | no | no | no | No count exists; the engine's evidence string is never projected (`gates.ts:713-...`) |
| Exact pinned values with unit and source | no | no | no | Manifest shows ruleset/difficulty/observability/perturbation/catalog/state hash only (`RunDetail.tsx:365-382`), none labelled as a fairness pin |
| Seed-set / stance / inspection reflected | no | no | no | These exist in the engine record (`gates.ts:57-64`) but no dashboard field carries them |
| Fairness card in Integrity desk | no | no | no | The desk renders game-integrity cards — boundary, ledger, probes, findings (`integrity-desk.tsx:280-317`, `:450-593`) — not fairness |
| Fairness evidence in run report | no | no | no | `EvidenceCard` renders gates, completeness, V9, baselines, catalog (`evidence-card.tsx:757-813`) only |
| Family filter with counts | no | no | no | No fairness table exists to filter |
| Labelled drop-section probe | no | no | no | Probe families are dry-run/replay/alias/phase-lock/batch/gate (`integrity-plan.ts:334-376`), not evidence-section probes |
| Denial names missing section | partial | no | no | Generic "No publication without these gates" banner lists V1 by id (`release-panel.tsx:161-175`); no section or knob is named |
| Advisory state labelled | no | no | no | A V-gate row is pass/fail/not-evaluated; no "advisory — does not gate" concept exists for fairness |
| Fairness finding / two-record compare | no | no | no | Findings cover NAV, cash and duplicate ids (`integrity-plan.ts:647-...`); no fairness producer or compare surface |

## Gaps

- **No fairness projection.** The engine record (`gates.ts:55-68`), evaluator (`:713-...`) and recomputation (`:79-89`) never reach a route; `release-evidence.ts:22-27` is the only place the word appears.
- **V1 cannot be decided.** With no release report passed at `runs.ts:727`, `buildValidityRelease` marks every gate `not-evaluated` (`validity-summary.ts:555-562`); the row is truthful but inert.
- **The knob surface is split and incomplete.** The manifest card shows ruleset, difficulty, observability, perturbation, catalog hash and state hash (`RunDetail.tsx:365-382`); stance, inspection probability and seed-set hash appear nowhere. Settings has global config rows (`SettingsScreen.tsx:92-99`), not a per-run pin inventory.
- **Pinned is not verified.** The engine checks non-null and cross-model equality; only seed set, inspection and stance are recomputed (`gates.ts:79-89`). The UI must say "pinned — not independently verified" for the rest rather than showing a green check.
- **Family mapping is engine-owned.** Prices, catalog and calibration families are hashes in the record; a UI that decomposed a hash would invent evidence.
- **No probe or restore.** The fail-closed story cannot be experienced; no fairness probe exists in the CLI-facing families either (`integrity-plan.ts:334-376`).
- **No advisory or finding.** A fairness record is either gated through V1 or absent; there is no advisory badge and no finding producer (`integrity-plan.ts:647-...`).
- **No glossary terms.** Knob, pinned, advisory and coverage are absent; the glossary defines gameplay terms such as Layer and Zone strip (`glossary.ts:979-1002`).

## Proposed UX

- **Fairness card in the Integrity desk:** a coverage headline — "18 observing knobs: 16 pinned, 2 unpinned (K-14, K-31)" — with every unpinned id listed in full, never a percentage alone. Family chips (Prices, Rules, Catalog, Calibration) carry counts and never hide the total.
- **Knob table:** one row per knob leading with what it changes ("grain sale price"), then the observation field it feeds, the pinned value with unit, the evidence section, and a state chip: `pinned`, `pinned — not verified`, `unpinned`, `not applicable`, `advisory`.
- **Knob drawer:** exact engine value at full precision with unit, the section id that pins it, the run that produced it, and Copy. A provenance legend states which fields are recomputed and which are pinned by agreement only — the current engine truth (`gates.ts:79-89`).
- **Labelled probe:** a control separate from Publish — "Test: drop one evidence section" — defaulting to the section with the fewest pinned knobs. A persistent banner stays until Restore: "Test probe active: section 'calibration' removed. Publication will be denied." Restore is one action.
- **Publish attempt:** an in-place denial naming the missing section and unpinned ids with links to their rows, or a pass showing the fairness record reference beside the seal. Reuse the existing missing-gate banner shape (`release-panel.tsx:161-175`) but populate it with section names, not just ids.
- **Fairness evidence section in the run report:** coverage, record hash, creation run, pinned/unpinned counts, probe history and per-field verifier states, built with `EvidenceSection` (`evidence-drawer.tsx:218`).
- **V1 hand-off:** the V1 row links to this card instead of only listing "1 evidence item not published" (`release-panel.tsx:60-65`).
- **Primary flow:** open fairness card → read coverage → filter a family → inspect one knob → copy its value → run coverage → drop a section → attempt publication → read denial → restore → read pass or file finding.

## Data and server needs

- Project a `FairnessView` from `ValidityEvidence.v1` (`gates.ts:55-68`): all fields per model, family, observation field, exact value, unit, evidence section, state and source run; plus coverage totals, record hash and an advisory flag.
- Read and pass the stored release report into `buildValidityRelease(summary, release)` (`runs.ts:727`, `validity-summary.ts:579-613`) so V1 can be pass or fail instead of always not-evaluated.
- Publish verifier detail per field — recomputed (seed-set hash, inspection probability, stance) versus pinned-only (difficulty, observability, perturbation) — from `FairnessRecomputation` (`gates.ts:79-89`); the UI must not infer it.
- Exact values come from the engine evidence record; the UI must never reconstruct a knob from the manifest (`RunDetail.tsx:365-382`).
- A probe endpoint scoped to practice runs returning a labelled simulated state, a restore action, and a fairness finding attached through the existing ledger (`integrity-plan.ts:647-...`).
- Two-record compare route for the expert stage, reusing the same projection.

## Accessibility

- The knob table is keyboard-navigable; the drawer traps focus, closes on Escape and returns focus to the originating row.
- Pinned, unpinned, advisory and probe states are icon plus text; the probe banner is a persistent polite live region.
- Knob ids, hashes and values use tabular figures and copy in full; long hashes wrap visually.
- Reduced motion: no count-up on the coverage summary; final numbers appear directly.
- First-use explainers for knob, pinned, advisory and coverage, and glossary entries.
- At 360 px the table becomes knob cards with no horizontal scroll; axe clean with the probe active and the denial shown, 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a model sees an observation built from world state; two models are comparable only if they saw the same knob values.
- **Likely misconception:** "The fairness section exists, so fairness is proven." A section can be prose or partial; coverage must compare the inventory against pinned values.
- **First success:** open one knob, see its exact value, and follow it to the section that pins it.
- **Teaching order:** what a knob is → inventory → a pinned value → coverage → fail-closed probe.
- **Safe practice:** the probe is a labelled test on a practice run; restore is one action and nothing real is published.

## Usability risks

- **A green "fairness: pass" hides unpinned knobs** — prevention: the summary expands to rows and lists unpinned ids; recovery: the denial links each missing section.
- **An advisory record is read as an enforced gate** — prevention: "advisory — does not gate" label with an icon everywhere; recovery: file a finding against the record.
- **A rounded UI value is mistaken for the pinned value** — prevention: exact digits, unit and source in the row; recovery: copy from the evidence record.
- **A probe is left active and mistaken for a real failure** — prevention: persistent banner and distinct probe state on rows; recovery: restore in one action.
- **Disabled Check-coverage with no reason** — prevention: it runs over the full inventory even while a filter is active, and says so; recovery: the summary lists unpinned ids.
- **A pinned-but-unverified knob is read as verified** — prevention: "pinned — not verified" chip and a provenance legend; recovery: treat it as a finding, not a pass.

## Emotional experience and pacing

- **Before:** healthy skepticism — the fairness badge is a claim until opened.
- **During:** diligence, with satisfaction as the pinned count climbs.
- **After:** confidence if coverage is complete; focused concern and a clear finding if not.
- **Peak and ending:** the denied publication proving the gate is real; the ending is a restored, fully pinned record or a filed finding. Remove the feeling that a green row proves more than it does.

## Juice and feedback moments

- **A knob row pins** (level 1): the row settles with exact value and section id; reduced motion: instant; sound: none.
- **Coverage gap or denied publication** (level 2): a calm amber card listing unpinned ids; reduced motion: static; sound: one low note, opt-in.
- **Fairness record complete and released** (level 3, milestone): a static seal with the record reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should a student ever see the knob inventory, or is it operator-only?
- When a system is off for a season, is its knob "not applicable" or "unpinned" — and who decides?
- How should very long pinned values (hashes, decimal prices) be shown without losing exactness?
- Can an advisory fairness record ever publish, and what warning must accompany the score?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The coverage table lists every observing knob with exact value or honest unavailable state.
- [ ] An unpinned knob visibly blocks publication and the denial names the missing section.
- [ ] An advisory record is labelled advisory and never rendered as a passing gate.
- [ ] The labelled probe restores in one action and the restored state is visible.
- [ ] No fairness value shown in the UI is computed by the UI.
- [ ] Knob rows lead with what they change; ids live in the drawer.
- [ ] The coverage summary is countable and lists every unpinned id.
- [ ] A pinned-but-unverified knob says so.
- [ ] At 360 px no horizontal overflow, and axe is clean with the probe active and denial shown.

## Core dependencies (out of scope)

- The `FairnessModelEvidence` shape and the set of knobs it pins are validity/engine authority (`gates.ts:55-68`).
- Observation construction decides which knobs affect what a model sees; the UI displays that mapping rather than inferring it (`gates.ts:713-...`).
- Fail-closed enforcement happens in the publication gate; the UI displays the verdict and reasons (`validity/publish-gate.ts:99-103`).
- Independent recomputation of difficulty, observability and perturbation is an engine verifier change (`gates.ts:79-89`); until then the UI can only label the gap.
