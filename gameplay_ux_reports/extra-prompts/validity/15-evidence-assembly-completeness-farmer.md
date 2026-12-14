# Evidence assembly completeness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/15-evidence-assembly-completeness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - assembly, automated collection and completeness exist in `src/farmbench/validity/evidence.ts` and the publish gate consumes them (`publish-gate.ts:68-79`), but the dashboard renders only a five-row run-record summary (`validity-summary.ts:138-153`) with no section checklist, source labels, missing-id report or release-wiring panel.

## What the prompt asks for

- The mandatory section manifest, by gate id and plain name.
- Assembly that leaves absent sections absent - never defaulted to pass.
- Knowing which sections are collected automatically, which stay opt-in, and that a skipped check fails closed.
- "Complete" defined as all mandatory sections present *and* passing.
- A missing-section report naming the specific gate ids.
- A labelled base-merge probe that removes one section; release must block.
- A release workflow that consults completeness at all, shown honestly either way.
- A supplied section labelled so it cannot mask a missing one.
- Present and passing shown as separate counts, with skipped shown as skipped.
- Surfaces: the Integrity Evidence bundle card, the run report's Evidence section and a release panel; brief Manual forms; a brief AI job detail.
- Accessibility: keyboard path, icon + text states, copyable gate ids, reduced motion, first-use tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mandatory manifest by gate id and plain name | no | no | no | `GATE_NAMES` (`gates.ts:270-284`) and `MANDATORY_GATE_IDS` (`gates.ts:287-298`) are server-side; no view projects them |
| Present / passing / missing summary | no | no | partial | Five run-record rows plus an all-pass `releaseReady` flag (`validity-summary.ts:138-153`), rendered by `EvidenceCard` (`evidence-card.tsx:52-98`) in the Report tab (`RunDetail.tsx:558-575`) |
| Per-section source: collected / supplied / absent / skipped | no | no | no | `ValidityEvidence` keeps sections only (`evidence.ts:109-178`); no source field is persisted or shown |
| Assemble from a partial input without defaults | no | partial | no | `buildValidityEvidence` spreads only supplied sections (`evidence.ts:109-178`); `normalizeEvidenceInput` (`evidence.ts:253-351`); CLI-only `--collect --base` (`scripts/validity-gates.ts:580-585`) |
| Collection panel: generated, opt-in and skipped | no | partial | partial | `collectAutomatedValidityEvidence` generates V6/V7/V9/V13 and leaves V1-V5/V8 opt-in (`evidence.ts:414-462`, note `:409-413`); output is console JSON (`scripts/validity-gates.ts:655-682`) |
| Complete = present and passing | no | partial | no | `validityEvidenceComplete` (`evidence.ts:374-383`) feeds the publish decision (`publish-gate.ts:68-79`); nothing renders it |
| Missing gate ids named | no | partial | no | `missingEvidenceSections` (`evidence.ts:386-393`) and `missingMandatoryGateIds` (`gates.ts:432-436`); the CLI prints a `missing` array (`scripts/validity-gates.ts:679`) |
| Remove-one-section probe | no | no | no | `--base` is a CLI argument (`scripts/validity-gates.ts:580-585`); no labelled probe, banner or restore exists |
| Release wiring visible | no | no | no | `scripts/release.ts:141-165` runs `validity:gates --collect` then `publish`, and blocks on a non-publishable collection (`scripts/release.ts:303-311`); no UI shows this |
| Supplied section labelled and non-masking | no | no | no | No source label is rendered anywhere |
| Journal / inbox entry | partial | partial | no | `InboxEntryView` (`protocol.ts:1179-1189`) is rendered by `journal-panel.tsx`; no evidence action writes one |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No Evidence bundle card. The Integrity desk is a chain-link audit with NAV residual, duplicate ids, collateral/liens, insurance, futures and quick actions (`integrity-desk.tsx:244-676`); `integrity-plan.ts` has no section model.
- The only validity surface is the run report's five-row summary, which says it reports only what the run record proves (`validity-summary.ts:15-16`, rows `:18-136`). The V1-V13 gate set never reaches the client.
- "Nine sections" is stale copy. `MANDATORY_GATE_IDS` lists ten ids - V1-V9 plus V13 (`gates.ts:287-298`) - and the strict profile lists thirteen (`gates.ts:301-315`). A UI must show the real list, not repeat "nine".
- No source provenance is persisted. `ValidityEvidenceInput` knows what was supplied (`evidence.ts:78-105`), but the assembled evidence drops that distinction, so "supplied masks missing" cannot be displayed honestly without a validity-authority addition.
- No wiring state. The release path does consult completeness through `publish` (`publish-gate.ts:68-79`), but a player cannot see that, and the dashboard never shows the decision.
- No probe, no denial banner, no restore. Conditional gates are a display trap: V10-V12 are omitted from results when their evidence is absent (`gates.ts:534-551`), so a naive checklist would hide them instead of marking them "not evaluated".
- `DeskViews` has no validity slice (`protocol.ts:931-...`), and Elysia has no validity route - only the run report builds a summary (`runs.ts:551-630`).
- Manual mode has nothing: `action-catalog.ts` contains no validity action and no evidence form.
- The AI cockpit shows logs and tool calls (`AIScreen.tsx`, `RunDetail.tsx` transcript), not which sections a job collected or skipped.

## Proposed UX

- **Evidence bundle card in the Integrity desk.** "7 of 10 sections present - 6 passing", a Missing chip with gate ids, and Open bundle. Never a lone percentage.
- **Section checklist** (one panel, progressive disclosure): Gate | Plain name | Present | Passing | Source | State. Source chips are Collected, Supplied, Absent and Skipped (with reason). Mandatory rows come first; profile-only rows collapse under "Strict profile".
- **Assembly panel:** per section, where it came from and an explicit "defaulted: no" answer, because the prompt's fear is a silent default.
- **Collection panel:** what automated collection produced, what stayed opt-in, and which checks were skipped with the reason.
- **Base-merge warning:** a supplied section keeps its "supplied" label, and the missing section stays listed beside it.
- **Wiring panel:** "Release consults completeness" with the step named (`validity:gates --collect` -> `publish`, `scripts/release.ts:141-165`), or "Not consulted" in amber.
- **Probe card (labelled test):** remove one section through a base merge; a persistent banner marks the probe and offers Restore in one action.
- **Empty state:** "No evidence bundle for this run. Collect evidence from a seed-1 season."
- Primary flow: open a finished run -> Integrity -> Evidence bundle -> read present/passing -> expand one section -> assemble from a partial input -> collect -> check completeness -> remove one section -> attempt release -> read the block -> restore -> file a finding if it published.

## Data and server needs

- A bounded `EvidenceBundleView`: `sections: { gateId, name, present, passing, source: 'collected' | 'supplied' | 'absent' | 'skipped', reason? }[]`, `summary: { total, present, passing, missingIds, failingIds }`, `wiring: { releaseConsults: boolean, step? }`, `profile: 'default' | 'strict'` and `probe?: { active, removedGateId }`.
- Routes such as `GET /api/runs/:runRef/evidence`, `POST .../evidence/collect`, `POST .../evidence/check` and `POST .../evidence/probe` (plus `.../probe/restore`) in `src/_elysia/app/src/routes/runs.ts`, mapped from `ValidityReleaseReport` (`gates.ts:264-268`) and `missingMandatoryGateIds` (`gates.ts:432-436`).
- Capture source provenance at assembly time (a small validity-authority addition), or the supplied/collected distinction is a UI guess.
- The probe operates on a server-side merged copy and is reversible; the real bundle is never edited.
- Post an `InboxEntryView` (`protocol.ts:1179-1189`) with the missing ids when a release is denied.
- Keep gate ids and evidence strings in the redacted payload; they are not seeds.

## Accessibility

- Keyboard path through the checklist, each expander and the probe dialog; focus returns to the originating row.
- Present, passing, missing, failing, supplied and skipped use icon + text, never colour alone.
- Gate ids are copyable and always paired with a plain name; counts use tabular figures.
- Reduced motion: no fill animation on the completeness meter; settled counts appear directly.
- "Evidence bundle", "section", "collected", "supplied" and "complete" get first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** a bundle has named sections; complete means present and passing; a supplied file is not collected evidence.
- **Likely misconception:** "all sections are present, so the bundle is complete" - passing matters, and a supplied section may mask a missing one.
- **First success:** see one missing section actually block a release.
- **Teaching order:** sections -> present -> passing -> missing ids -> base merge -> release.
- **Safe practice:** the partial probe works on a copy; restore is one action.

## Usability risks

- **A base file masks a missing section** - prevention: every section carries a source label; recovery: remove the base and recollect.
- **Present but failing is read as complete** - prevention: separate present and passing columns; recovery: open the failing gate.
- **Completeness is computed but never consulted** - prevention: the wiring panel names the consumer; recovery: file a finding.
- **A skipped deterministic check counts as pass** - prevention: a distinct "skipped" state with its reason; recovery: file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a bundle with nine of ten looks complete at a glance.
- **During:** diligence, with a clerk's satisfaction as each section is accounted for.
- **After:** confidence when completeness blocks; concern when the release ignored it.
- **Peak and ending:** the peak is a removed section stopping the release; the ending is a complete bundle or a filed finding.

## Juice and feedback moments

- **A section is present and passing** (level 1): the row settles with its source; reduced motion: instant settle; sound: none.
- **An incomplete bundle is blocked** (level 2): a calm amber card with the missing ids; reduced motion: static card; sound: one low note, opt-in.
- **A complete bundle is accepted at release** (level 3, milestone): a static stamp with the gate ids; reduced motion: the same stamp; sound: quiet completion, opt-in.

## Open questions

- Should students see every mandatory section, or only the combined completeness verdict?
- Which sections can legitimately stay opt-in, and who supplies them?
- Should a base file ever supply a section, or only annotate?
- Is "all passing" too strict for a draft bundle that is not yet published?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The bundle lists every mandatory section with present and passing states.
- [ ] An absent section stays absent and is never defaulted to pass.
- [ ] Completeness requires every mandatory section present and passing.
- [ ] Removing one section through the base merge blocks the release.
- [ ] The release path consults completeness, or its absence is shown as a finding.
- [ ] A supplied section is labelled and cannot mask a missing one.
- [ ] A skipped check is shown as skipped, not as pass.

## Core dependencies (out of scope)

- The validity evidence shape, assembly, automated collection and completeness helpers are validity authority (`src/farmbench/validity/evidence.ts`).
- Gate evaluation treats an absent section as missing; the UI displays that result rather than inferring it (`gates.ts:438-553`).
- The release workflow consumes completeness (`scripts/release.ts`, `publish-gate.ts`); the UI shows whether it does and what it decided.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No Evidence bundle card. The Integrity desk is a chain-link audit with NAV residual, duplicate ids, collateral/liens, insurance, futures and quick actions (`integrity-desk.tsx:244-676`); `integrity-plan.ts` has no section model.
  - The only validity surface is the run report's five-row summary, which says it reports only what the run record proves (`validity-summary.ts:15-16`, rows `:18-136`). The V1-V13 gate set never reaches the client.
  - "Nine sections" is stale copy. `MANDATORY_GATE_IDS` lists ten ids - V1-V9 plus V13 (`gates.ts:287-298`) - and the strict profile lists thirteen (`gates.ts:301-315`). A UI must show the real list, not repeat "nine".
  - No source provenance is persisted. `ValidityEvidenceInput` knows what was supplied (`evidence.ts:78-105`), but the assembled evidence drops that distinction, so "supplied masks missing" cannot be displayed honestly without a validity-authority addition.
  - No wiring state. The release path does consult completeness through `publish` (`publish-gate.ts:68-79`), but a player cannot see that, and the dashboard never shows the decision.
  - No probe, no denial banner, no restore. Conditional gates are a display trap: V10-V12 are omitted from results when their evidence is absent (`gates.ts:534-551`), so a naive checklist would hide them instead of marking them "not evaluated".
  - `DeskViews` has no validity slice (`protocol.ts:931-...`), and Elysia has no validity route - only the run report builds a summary (`runs.ts:551-630`).
  - Manual mode has nothing: `action-catalog.ts` contains no validity action and no evidence form.
  - The AI cockpit shows logs and tool calls (`AIScreen.tsx`, `RunDetail.tsx` transcript), not which sections a job collected or skipped.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
