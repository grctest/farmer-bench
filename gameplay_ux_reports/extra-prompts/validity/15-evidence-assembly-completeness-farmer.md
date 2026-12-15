# Evidence assembly completeness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/15-evidence-assembly-completeness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run report already renders a present/passing section checklist with missing ids and a release-wiring badge, but no Guided Farm evidence-bundle card exists, the release route attaches no report so the checklist is always empty, and the wiring claim is hard-coded rather than measured.

## What the prompt asks for

- A manifest of every mandatory evidence section, shown by gate id and plain name.
- Honest assembly: a partial input leaves absent sections absent, never defaulted to pass.
- Collection status per section: produced automatically, left opt-in, or skipped with the reason; a skipped check fails closed.
- A definition of complete: every mandatory section present *and* passing.
- A missing-section report that names the specific gate ids.
- A reversible probe that removes one section through a labelled base merge, and a release attempt that must block.
- Proof that the release workflow actually consults completeness.
- A source label on every section - collected, supplied or absent - so a hand-supplied file can never mask a missing one.
- An empty state that teaches how to get a bundle, and a receipt that survives dismissal.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mandatory section manifest by gate id and plain name | no | partial | no | `src/_astro/src/components/play/evidence-card.tsx:655-713` pairs id and name in the run-report table; nothing in `/game` |
| Present and passing kept as separate facts | no | yes | no | `evidence-card.tsx:695-700`; row shape `src/_elysia/app/src/protocol.ts:381-393` |
| Missing and failing ids named | no | partial | no | `evidence-card.tsx:630-640` prints raw ids only, with no plain names beside them |
| Per-section source: collected / supplied / absent | no | no | no | `protocol.ts:388-393` allows only `release report` or `not stored` |
| Skipped check shown as skipped, never pass | no | no | no | the state union at `protocol.ts:392` has no `skipped` member |
| Complete means all present *and* passing | no | partial | no | `src/_elysia/app/src/validity-summary.ts:510` computes `publishable && missingIds.length === 0`; failing ids are listed but not part of `complete` |
| Release wiring shown as measured | no | no | no | `validity-summary.ts:511-516` hard-codes `releaseConsults: true`; `routes/runs.ts:703` passes no report |
| Removal probe through a base merge | no | no | no | `src/_astro/src/game/release-evidence.ts:119-123` says the assembled bundle is not stored; `integrity-plan.ts:340-371` has six probe families, none for evidence |
| Restore and receipt | no | no | no | no evidence-bundle surface exists anywhere |
| Collection job view | no | no | partial | `src/_astro/src/components/ai/live-output.tsx:124-126` shows only attempts N/M |

Legend: yes = the surface shows it today; partial = an adjacent element exists but does not do the job; no = nothing does it. Guided Farm = the `/game` screen and Farm Office desks; Manual = the `/play` forms and the `/runs` evidence views; AI cockpit = the `/ai` job view.

## Gaps

- The only completeness surface is the run report (`RunDetail.tsx:619` mounts `EvidenceCard`), and the release route never supplies a release report (`routes/runs.ts:703` calls `buildValidityRelease(summary)`), so every run renders "0 of 10 mandatory sections present" and the "No evidence bundle is stored" empty state (`evidence-card.tsx:715-720`) even when the validity tooling produced one.
- The wiring badge claims "Release consults completeness" unconditionally (`validity-summary.ts:512` rendered at `evidence-card.tsx:613-619`); the prompt's requirement is a panel that can say "Not consulted" - the UI cannot currently express that.
- The prompt's nine-item manifest is ten mandatory ids in the authority (`src/farmbench/validity/gates.ts:317-328`: V1-V9 and V13) and thirteen rows in the view (`validity-summary.ts:92`); the report must use the authority's count rather than draw nine.
- `validityEvidenceComplete` returns true when `requireAllGates: false` and the report has at least nine results (`src/farmbench/validity/evidence.ts:421-426`) - exactly the "eight of nine looks complete" failure the prompt warns about; no caller passes it today, but the branch is exported.
- No row can read `supplied` or `skipped`: `ValiditySectionRowView.source` is only `release report | not stored`, and its state only `pass | fail | missing | not-evaluated` (`protocol.ts:381-393`).
- Missing and failing ids are bare monospace strings (`evidence-card.tsx:631-640`), which is the "raw gate id without its plain name" the prompt forbids; they are not copyable.
- There is no filter by state, no per-row detail and no proof of which verifier produced a pass; a glance cannot separate missing from failing.
- The checklist sits inside `overflow-auto` (`evidence-card.tsx:650`), so at 360 px it scrolls horizontally instead of becoming a single column.
- No assembly panel, collection panel, base-merge warning, probe banner, restore or receipt exists; all are named "not published" at `release-evidence.ts:119-128`.
- The Integrity desk's probe drawer covers dry-run, replay, alias, phase-lock, batch and gate only (`integrity-desk.tsx:1877-1950`); there is no evidence family.
- `EvidenceDrawer` provenance offers only `produced by run | supplied by hand | not published` (`src/_astro/src/components/common/evidence-drawer.tsx:10-14`) - it cannot distinguish collected from supplied per section.

## Proposed UX

- **Integrity desk, Boundaries tab:** an "Evidence bundle" card directly under Guard state and above Enterprise coverage (`integrity-desk.tsx:1378-1384`). Header: title, one state chip (`complete`, `incomplete`, `no bundle attached`) and a wiring chip that appears only when it is measured.
- **Summary line, counts only:** "7 of 10 mandatory sections present · 6 passing · missing V3, V5, V8 · failing V6". Gate ids in the summary are paired with plain names ("V5 Farm feasibility"). Never a percentage alone, so a failing section cannot round to 100%.
- **Checklist as stacked rows:** `V5` chip, "Farm feasibility", then `Present no · Passing no · Source absent` and a state badge with an icon and the word. At `sm` and up the same rows align into the template's columns; below that they stack.
- **Filter chips with counts:** All (13) · Missing (3) · Failing (1) · Supplied (0) · Skipped (0), each an `aria-pressed` toggle. The removal probe picks from the filtered checklist, never a free-text id.
- **Row detail:** selecting a row opens the existing `EvidenceDrawer` with Section (id, name), Source (collected from the seed-1 season / supplied by `<file>` / absent), Passing (verifier and detail) and a Copy gate id button.
- **Supplied rows show both lines:** "V4 supplied by base-merge `<name>`" and "V4 not collected". The underlying missing section is never replaced by the supplied one.
- **Assembly and collection are read-only panels.** With no bundle: one honest row - "No evidence bundle is attached. Collect it from a seed-1 season; the command is shown to copy." No file input inside the game.
- **Probe, only when the server can assemble a copy:** "Remove one section (test)" opens a bounded dialog listing gate ids with their plain names; confirming creates a clearly labelled test bundle with a banner "Test bundle - V6 removed" and one Restore button.
- **Release row:** "Release consults completeness at `validity:gates --collect -> publish`" or "Not consulted - file a finding" in amber. There is no Publish button in the game; `action-catalog.ts` has no publish action.
- **Receipt:** the card keeps the summary, the missing ids and the wiring verdict until Dismiss, with a Copy summary button. A partial bundle is never replaced by a bare percentage.
- **Primary flow:** (1) notice the card; (2) read the two counts and the ids; (3) filter to missing; (4) open one row and read its source; (5) if a bundle is attached, probe one removal; (6) attempt release and read the block; (7) restore and file a finding when the wiring is not consulted.

## Data and server needs

- `/api/runs/:runRef/release` already exists (`routes/runs.ts:684-704`) but must load an attached release report before `buildValidityRelease` can be honest; today it passes nothing (`:703`).
- `ValidityCompletenessView` (`protocol.ts:396-416`) needs a per-row `source: 'collected' | 'supplied' | 'absent' | 'skipped'`, a `skipped` state with a reason, `suppliedBy`, `verifier`, and wiring per consumer (leaderboard, season report, release) instead of one boolean.
- `buildEvidenceCompleteness` (`validity-summary.ts:466-519`) must derive wiring from the report's callers rather than assert it, and `complete` should read the failing set explicitly.
- A base-merge probe needs a server-side assembly endpoint returning a copy and its diff; until it exists the control is disabled with the reason on screen.
- Collection job status comes from the jobs route (`src/_elysia/app/src/routes/jobs.ts`); the game reads it and never runs it.
- Gate plain names already exist as `GATE_NAMES` (`gates.ts:299-313`) and are mirrored at `validity-summary.ts:75-89`; reuse them rather than inventing labels.

## Accessibility

- Keyboard path: filter chips, then rows, then the drawer; Escape closes; focus returns to the originating row.
- Present, passing, missing, failing, supplied and skipped are icon + word; a badge colour is never the only signal.
- Counts use tabular figures; gate ids are copyable and always paired with names; long ids wrap visually but copy in full.
- Reduced motion: counts and states appear settled with no meter fill; the settled value is the only value.
- First-use tooltips for "evidence bundle", "section", "collected", "supplied" and "complete" through the glossary pattern (`glossary-dialog.tsx`).
- At 360 px rows become definition lists with no horizontal scroll; probe and restore controls are 44 px.
- Each row's accessible name reads "V5 Farm feasibility: present no, passing no, source absent, state missing"; axe is clean with the probe dialog open.

## Player mental model and learnability

- **Prerequisites:** a bundle is made of named sections; complete means present and passing; a supplied file is not collected evidence.
- **Likely misconception:** "eight of ten is basically complete" and "a base file that fills a gap is fine". The card must show the two counts and keep the missing line under a supplied one.
- **First success:** see one removed section actually block a release, then restore it.
- **Teaching order:** sections, present, passing, missing ids, supplied versus collected, wiring, probe.
- **Safe practice:** the probe runs on a copy; Restore is one action; nothing published is edited.

## Usability risks

- **A base file masks a missing section** - prevention: every row carries a source label and the missing row stays; recovery: remove the base and recollect.
- **Present-but-failing is read as complete** - prevention: separate columns and two counts, never a percent; recovery: open the failing row.
- **Completeness is computed but never consulted** - prevention: the wiring panel names each consumer and can say "not consulted"; recovery: file a finding from the card.
- **A skipped deterministic check counts as pass** - prevention: a distinct skipped state with its reason; recovery: file a finding.
- **The wiring badge lies because it is hard-coded** - prevention: derive it or show "not measured"; recovery: the "not measured" chip is itself a finding.
- **Rounding shows 100% with one section failing** - prevention: integer counts only; recovery: open the missing rows.

## Emotional experience and pacing

- **Before:** skepticism - a bundle with eight sections looks done at a glance.
- **During:** diligence; each accounted-for row feels like a clerk closing a manifest.
- **After:** confidence when removal blocks; concern when the release ignored it.
- **Peak and ending:** the peak is a removed section stopping the release; the ending is a complete bundle or a filed finding that keeps the ids.

## Juice and feedback moments

- **A section settles to present and passing** (level 1): the row's state chip crossfades to "passing" and the counts tick once; reduced motion: instant; sound: none.
- **An incomplete bundle blocks** (level 2): a calm amber summary line with the ids, no shake; reduced motion: static; sound: one low note, opt-in.
- **A complete bundle is accepted at release** (level 3): a static stamp listing the gate ids, once per run; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see all thirteen rows, or only the ten mandatory ones with the conditional three folded away?
- Which sections legitimately stay opt-in, and who is allowed to supply them?
- Should a base file ever supply a section, or only annotate a collected one?
- Is "all passing" too strict for a bundle that is attached but not yet released?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The card lists every mandatory section with present and passing as separate facts.
- [ ] An absent section stays absent and is never defaulted to pass.
- [ ] Completeness requires all mandatory sections present and passing.
- [ ] Removing one section through a labelled probe blocks the release.
- [ ] The wiring row says "Not consulted" when the release does not consult it.
- [ ] A supplied section is labelled and the underlying missing row stays visible.
- [ ] A skipped check reads "skipped" with its reason, never pass.
- [ ] Missing and failing ids are paired with plain names and are copyable.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test assembles from a partial input and asserts absent sections stay absent.

## Core dependencies (out of scope)

- The validity evidence shape, assembly, automated collection and completeness helpers are validity authority (`src/farmbench/validity/evidence.ts`, `gates.ts`).
- Gate evaluation treats an absent section as missing; the UI displays that result rather than inferring it.
- The release workflow consumes completeness; the UI shows whether it does and what it decided.
- A base-merge probe endpoint is server/validity work; the UI can only display its result.
