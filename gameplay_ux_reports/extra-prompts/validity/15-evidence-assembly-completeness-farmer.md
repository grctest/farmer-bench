# Evidence assembly completeness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/15-evidence-assembly-completeness-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every cited symbol was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the run report already renders a section checklist with present/passing columns, missing ids and a release-wiring badge, and the summary builder is deliberately honest about absent sections. But the checklist is driven by `RELEASE_GATE_IDS` (13 gate rows, 10 mandatory), not the nine-bundle-section manifest the prompt describes; the release route attaches no report so every row is missing or `not-evaluated` and `complete` is always false; the wiring claim is hard-coded; and there is no base-merge probe, source label for supplied sections, or assembly receipt. Newly noted this run: `MANDATORY_GATE_IDS` is exactly `V1-V9 + V13` (`gates.ts:325-336`), so the dashboard's "Sections present: 0 of 10 mandatory" directly contradicts the prompt's "nine-item manifest" - a copy/entity mismatch worth resolving rather than papering over.

## What the prompt asks for

- See the nine mandatory sections by gate id and plain name.
- Assemble honestly: a partial input leaves absent sections absent, never defaulted to pass.
- Distinguish automated collection from opt-in sections and show skips with reasons.
- Define complete as all nine present **and** all passing.
- Name the specific missing gate ids in the report.
- Probe a partial bundle by removing one section through a labelled base merge; release must block.
- Wire the release workflow to consult completeness at all.
- Label a hand-supplied section so it cannot mask a missing one.
- Keep counts as "present / passing / missing", never a rounded percentage.
- Stack the checklist at 360 px with copyable ids and 44 px probe controls.

## Current UX support

Legend: yes = rendered end to end; partial = a generic shell or honest unavailable label exists; no = nothing reaches the screen. Evidence view, juice 0.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Section checklist on the run report | no | no | partial | `EvidenceCompletenessSection` (`evidence-card.tsx:611-737`), mounted at `evidence-card.tsx:796-798` |
| Nine named sections by gate id + plain name | no | no | partial | Checklist uses `RELEASE_GATE_IDS` (13) and `GATE_LABELS` (`validity-summary.ts:77-94`); `MANDATORY_GATE_IDS` has 10 (`gates.ts:325-336`) |
| Present vs passing as separate columns | no | no | yes | `present` / `passing` columns (`evidence-card.tsx:707-712`); summary prints both counts (`evidence-card.tsx:634-641`) |
| Absent section never defaulted to pass | no | no | partial | `state` is `missing` for required, `not-evaluated` otherwise (`validity-summary.ts:494-501`) |
| Missing / failing ids named | no | no | partial | `missingIds`, `failingIds` printed (`evidence-card.tsx:642-653`), but all ids are missing when no report is attached |
| Complete requires present and passing | no | no | no | `complete = release?.publishable === true && missingIds.length === 0` (`validity-summary.ts:512`); no release report is passed (`routes/runs.ts:727`) |
| Collected / supplied / absent / skipped source labels | no | no | partial | `source` is `release report` or `not stored` (`validity-summary.ts:493`); there is no `supplied` or `skipped` state |
| Base-merge warning for a supplied section | no | no | no | No base-merge concept in `evidence-card.tsx` or `release-evidence.ts:120-129` |
| Partial-bundle removal probe | no | no | no | No probe concept in `src/_astro/src/components/play` |
| Release wiring named | no | no | partial | Badge `Release consults completeness` + one step string (`evidence-card.tsx:623-631`, `validity-summary.ts:513-518`) |
| Release result / receipt with missing ids | no | no | no | `ReleasePanel` shows gate rows and chips (`release-panel.tsx:155-174`), not a release-command result |
| Empty state with next action | no | no | partial | "No evidence bundle is stored with this run. Collect evidence from a seed-1 season." (`evidence-card.tsx:729-734`) |
| Keyboard / 360 px / axe-clean on probe | partial | n/a | n/a | Caption + `<th scope>` + `overflow-auto` (`evidence-card.tsx:662-727`); no probe dialog to audit |

## Gaps

- **No release report is attached.** `/api/runs/:runRef/release` calls `buildValidityRelease(summary)` with no release input (`routes/runs.ts:727`), so `buildEvidenceCompleteness(undefined)` (`validity-summary.ts:539`) produces 13 rows with no `present` results, `presentCount = 0` and `complete = false` (`validity-summary.ts:503-520`). The checklist is structurally correct but always empty.
- **The manifest size disagrees with the prompt.** `MANDATORY_GATE_IDS` is V1-V9 plus V13 (`gates.ts:325-336`); `RELEASE_GATE_IDS` is 13 (`validity-summary.ts:94`), with V10-V12 conditional. The dashboard says "0 of 10 mandatory" (`evidence-card.tsx:637-639`), not nine. A player following the prompt's nine-item manifest will not find it.
- **No supplied/skipped source state.** `ValiditySectionRowView.source` is only `release report` or `not stored` (`validity-summary.ts:493`); there is no way to show that a section came from a hand-supplied base file or that a deterministic check was skipped.
- **A base file can mask a missing section invisibly.** `release-evidence.ts:120-123` names the gap ("assembled bundle not stored with the run"), but the UI only prints it as a muted line (`release-panel.tsx:257-267`); there is no source label on a row and no "which won" note.
- **The wiring claim is a constant.** `validity-summary.ts:513-518` sets `releaseConsults: true` and a step string unconditionally, so "completeness computed but never consulted" cannot be represented.
- **No probe or restoration.** Nothing removes one section through a labelled base merge, states which release path should fail, keeps the removed id plus both results, or restores the real bundle.
- **No assembly receipt.** The only "receipt" is the gate evidence drawer (`release-panel.tsx:294-325`); nothing persists an assembly or release-attempt outcome.
- **Percentages exist elsewhere.** `CatalogProvenanceSection` shows a coverage percentage (`evidence-card.tsx:274-278`), illustrating the pattern the prompt forbids for bundles - a future completeness meter must stay as counts.

## Proposed UX

Extend the Report tab with an Evidence bundle card; reuse the **EvidenceCompletenessSection** table, **EvidenceDrawer**, **Badge**, the file-picker pattern from the shop/records surfaces, and the probe/receipt vocabulary. No new desk.

- **Bundle card** header: `Evidence · complete / incomplete`, with "Sections present: X of Y mandatory; Z passing", the exact missing and failing ids, and the wiring badge. Use the server's counts - never recompute and never a bare percentage.
- **Checklist**: one row per section with `Gate | Plain name | Present | Passing | Source | State`. Source values are `collected`, `supplied`, `absent`, `skipped (reason)`. A supplied row keeps the underlying missing section visible and reads "supplied - not collected". Skipped is a word, never a green tick.
- **Assembly panel**: a file picker with the path shown read-only and a label stating which sections the partial input carries **before** assembly. After assembly, each row states where it came from and whether it was defaulted - the answer must always be "no".
- **Collection panel**: generated sections, opt-in sections and skipped checks with reasons.
- **Base-merge warning**: an amber row - "A supplied section cannot stand in for a collected one" - with the section named and a `Remove base and recollect` action.
- **Partial-bundle probe** (labelled test): chooses exactly one gate id from the checklist (never a free-text id), applies it through a labelled base merge, states which release path should fail, and keeps expected/observed verdicts side by side. `Restore` returns the real bundle.
- **Release result list**: shows the completeness entry with the missing ids, or "absent - finding", before Release and in the receipt.
- **Receipt**: the nine/ten rows, the missing ids and the release verdict, retained until dismissed.

Primary flow: Runs → run detail → Report → Evidence bundle card → open a section → Assemble from partial input → Collect → Check completeness → Probe removal → read the denial → `File finding` or `Restore`.

## Data and server needs

- Attach a release report to the report/release routes so `buildEvidenceCompleteness` receives real section results (`routes/runs.ts:672-728`, `validity-summary.ts:468-521`).
- Publish a bundle view on `RunReportView`: section rows with `source` (`collected`/`supplied`/`absent`/`skipped`), `skipReason`, present/passing flags and the bundle's era. Do not infer these in the client.
- Add a read-only assemble/probe route: accept a labelled partial bundle, keep absent sections absent, remove one chosen id in a copy, and return which release paths blocked. Never persist probe evidence.
- Replace the constant wiring field with a real consumer list from the release tooling, so "not consulted" is representable (`validity-summary.ts:513-518`).
- Resolve the count mismatch: either project a nine-section manifest from validity authority or update the prompt/report vocabulary to the current ten mandatory gates (`gates.ts:325-336`).
- Redaction: bundle file paths are read-only labels, not player copy; probes are unranked; ids are paired with plain names.

## Accessibility

- Keyboard path through the checklist, assembly file picker and probe dialog; focus returns to the originating row on close.
- States are icon + text: `present`, `passing`, `missing`, `failing`, `supplied`, `skipped`. "Supplied" is a word, not a badge colour.
- Gate ids are copyable and always paired with plain names; counts use tabular figures.
- Reduced motion: no fill animation on a completeness meter; settled counts appear directly.
- Tooltips on first use for "evidence bundle", "section", "collected", "supplied" and "complete".
- 360 px: the checklist becomes a single column with no horizontal scroll; probe and `Restore` controls are 44 px.
- Axe clean (no serious/critical) with the probe open; each row's accessible name contains gate id, plain name and state.

## Player mental model and learnability

- **Prerequisites:** a bundle has named sections; complete means present and passing; a supplied file is not collected evidence.
- **Likely misconception:** "all sections are present, so the bundle is complete." Passing matters too, and a supplied section may mask a missing one.
- **First success:** see one missing section actually block a release.
- **Teaching order:** sections → present → passing → missing ids → base merge → release.
- **Safe practice:** the partial probe works on a copy; `Restore` is one action and nothing published is edited.

## Usability risks

- **A base file masks a missing section** - prevention: every row carries a source label; recovery: remove the base and recollect. Today no source label exists (`validity-summary.ts:493`).
- **Present but failing reads as complete** - prevention: separate present and passing columns (`evidence-card.tsx:707-712`); recovery: open the failing gate.
- **Completeness is computed but never consulted** - prevention: the wiring panel names a real consumer; recovery: file a finding. The current claim is a constant (`validity-summary.ts:513-518`).
- **A skipped deterministic check counts as pass** - prevention: a distinct `skipped` state with its reason; recovery: file a finding.
- **A percentage rounds to 100 with a failing section** - prevention: counts read "X of Y present; Z passing"; recovery: open the failing row.
- **A supplied section is silently preferred** - prevention: the assembly panel says which source won; recovery: remove the base and recollect.

## Emotional experience and pacing

- **Before:** skepticism - a bundle with eight of nine looks complete at a glance.
- **During:** diligence, a clerk's satisfaction as each section is accounted for.
- **After:** confidence when completeness blocks; concern when the release ignored it.
- **Peak and ending:** the peak is a removed section stopping the release; the ending is a complete bundle or a filed finding.
- **Feeling to remove:** the false orderliness of "0 of 10 mandatory" on every run (`evidence-card.tsx:637-639`).

## Juice and feedback moments

Evidence view - level 0 ledger; probe control at level 1 at most.

- **A section is present and passing** (level 0): the row settles with its source; reduced motion: instant; sound: none.
- **An incomplete bundle is blocked** (level 1): a calm amber card with the missing ids; reduced motion: static card; sound: one low note, opt-in, visual twin always present.
- **A complete bundle is accepted at release** (level 1): a static stamp with the section ids; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see all sections, or only the combined completeness verdict?
- Which sections can legitimately stay opt-in, and who supplies them?
- Should a base file ever supply a section, or only annotate it?
- Is "all passing" too strict for a draft bundle that is not yet published?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bundle lists every section with present and passing states.
- [ ] An absent section stays absent and is never defaulted to pass.
- [ ] Completeness requires present **and** passing.
- [ ] Removing one section through the base merge blocks the release.
- [ ] The release path consults completeness, or its absence is a finding.
- [ ] A supplied section is labelled and cannot mask a missing one.
- [ ] A skipped check is shown as skipped, not as pass.
- [ ] No raw gate id appears without its plain name; no bundle path or JSON is shown.
- [ ] The summary reports present and passing separately, never a percent alone.
- [ ] The removal probe targets exactly one id from the checklist, is reversible, and the denial names the missing ids.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test assembles from a partial input and asserts absent sections stay absent.

## Core dependencies (out of scope)

- The evidence shape, assembly, automated collection and completeness helpers are validity authority (`evidence.ts:115,396-498`; `gates.ts:470-475`).
- Gate evaluation treats an absent section as missing (`validity-summary.ts:457-521`); the UI displays that projection rather than inferring it.
- The release workflow consumes completeness and decides publication (`gates.ts:477-572`); the UI shows whether it does and what it decided.
- The nine-vs-ten manifest count is validity authority; the UI must not silently reconcile a mismatch (`gates.ts:325-336`).
