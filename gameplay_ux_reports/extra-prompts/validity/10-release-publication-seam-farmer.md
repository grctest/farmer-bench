# Release publication seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/10-release-publication-seam-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the trust bug is fixed (the badge now reads "Run artifacts verified" / "Run artifacts incomplete" / "Gate summary not reported", a paragraph scopes it to the saved run record, and each row carries a plain-language meaning), but the release/publication seam itself is still absent: no V1-V9 projection, no dominance count or shortfall, no drafted/written/published state, no publish dialog, probe, denial banner or finding workflow reaches the dashboard.

## What the prompt asks for

- A Season report card showing the gate summary, the dominance seed count and whether the report is drafted, written or published.
- A preconditions list walking V1-V9, each with id, plain name, state (pass / fail / missing verifier / not run) and an evidence link.
- A dominance panel with seeds collected against the minimum, the shortfall, and whether the count was default or explicit.
- A write path that records gate statuses and evidence, not prose only, plus a preview warning when sections are missing.
- A distinct report state chip - drafted, written, published - never one ambiguous "done".
- A publish dialog previewing what will be published, the gate summary and the dominance count.
- A labelled probe with the default dominance count that V7 must deny, plus an explicit override control.
- A denial banner naming the failing gate and the shortfall, and a finding workflow when the seam lets something through.
- A job view for an automated release that shows the command, the gates it called and the dominance count used.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Season report card with gate summary, dominance count, report state | no | no | no | `SeasonReportView` (`src/_elysia/app/src/protocol.ts:374-381`) returns totals, failures and leaderboard; `getSeasonReport` (`src/_astro/src/api/client.ts:213`) has no caller; there is no seasons page in `src/_astro/src/pages` |
| V1-V9 rows with id, plain name, state and evidence | no | no | partial | `src/_astro/src/components/play/evidence-card.tsx:87-124` shows five run-artifact rows (`src/_elysia/app/src/validity-summary.ts:141-147`), not V1-V9 (`src/farmbench/validity/gates.ts:270-284`); `ValidityReleaseReport` (`gates.ts:265-268`) is not served |
| "Missing verifier" state never shown as pass or blank | no | no | partial | `GATE_STATES` and `STATE_LABELS` (`evidence-card.tsx:6-31`) support it, but only for the five artifact rows |
| Plain-language meaning per gate row | no | no | partial | `GATE_MEANINGS` / `GateMeaning` (`evidence-card.tsx:57-70`) cover manifest, archive, ranking, outcome, provenance only |
| Badge that does not read as publication approval | no | no | yes | `ReleaseBadge` (`evidence-card.tsx:46-55`) plus the scoping paragraph (`:90-94`) |
| Dominance panel: seeds vs minimum, shortfall, default vs explicit | no | no | no | `evaluateDominance` (`gates.ts:889-899`); `collectDominanceEvidence(seeds = 4)` (`src/farmbench/validity/exploits.ts:1033`); nothing is served |
| Explicit override below the minimum | no | no | no | Season evidence throws below 4 (`src/farmbench/season/reports.ts:496-502`); no UI |
| Report records gates and evidence, not prose | no | no | no | `writeSeasonReport` refuses a non-publishable validity (`reports.ts:587`, `:597-601`) and stores it (`:618-629`); no player surface |
| Report preview with a missing-section warning | no | no | no | The API report has no validity field (`protocol.ts:374-381`) |
| Distinct drafted / written / published | no | no | no | `sealStatus` is `sealed` / `legacyUnsealed` (`protocol.ts:377`); the CLI publish is a dry run (`src/farmbench/cli.ts:291-294`) |
| Publish dialog with preview and confirmation | no | no | no | No publish route; `JobKind` is `run` / `season` (`protocol.ts:403`) |
| Denial banner naming the gate and shortfall | no | no | no | `src/farmbench/validity/publish-gate.ts:81-95` builds `gates failed: ...`; only `cli.ts:280-285` prints it |
| Probe with the default dominance count | no | no | no | The default 4 equals V7's minimum (`exploits.ts:1033`, `gates.ts:895`); no probe surface |
| Job detail showing release command, gates called, dominance count | no | no | partial | `JobView` has `argvSummary` / `lastLogLine` (`protocol.ts:427-428`), `src/_astro/src/islands/AIScreen.tsx:717`, `:735-751`; no gate entries |
| Finding workflow | no | no | no | None of the 110 actions in `src/_astro/src/game/action-catalog.ts:42-961` is a release finding; `InboxEntryView` exists (`protocol.ts:1203-1213`) |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The V1-V9 report never reaches the dashboard. `validityReleaseReport` (`gates.ts:559-568`) is called by `evaluatePublicationGate` (`publish-gate.ts:66`), `src/farmbench/validity/evidence.ts:379` / `:390` and `scripts/validity-gates.ts:144` / `:379` / `:665`; no file under `src/_elysia` imports it.
- The season report route drops what the artifact can carry. `SeasonReport` has `validity` and `catalogProvenance` (`reports.ts:87-88`) and `writeSeasonReport` persists them (`:618-629`), but `/api/seasons/:seasonId/report` builds from attempts only (`src/_elysia/app/src/routes/seasons.ts:194-224`, `buildSeasonReport` at `:206`) and `SeasonReportView` exposes no validity, dominance or report state (`protocol.ts:374-381`).
- No UI reads the season report. `getSeasonReport` (`client.ts:213`) has no caller, and `src/_astro/src/pages` contains ai, compare, game, index, play, runs, settings - no seasons page.
- The five-row summary is run-artifact scope. Rows are manifest / archive / ranking / outcome / provenance (`validity-summary.ts:141-147`); `releaseReady` means all five pass (`:150`); `buildValiditySummary` is called only from the run-report route (`routes/runs.ts:584`).
- The badge fix is honest but cosmetic relative to the seam. `ReleaseBadge` (`evidence-card.tsx:46-55`) and the paragraph (`:90-94`) now say publication is decided elsewhere, but nothing elsewhere is reachable from the dashboard, so the sentence points at an absent surface.
- The badge lives only in the AI cockpit. `EvidenceCard` renders in the Run detail Report tab (`src/_astro/src/islands/RunDetail.tsx:558`, `:571`); the Guided Farm Integrity desk (`src/_astro/src/components/game/integrity-desk.tsx:190`) and its tab (`office-dialog.tsx:179-181`) have no release content.
- The dominance premise is false at the default. The collector defaults to exactly 4 seeds (`exploits.ts:1033`), which is V7's minimum (`gates.ts:895`), so the default satisfies V7 with zero margin rather than failing it; a probe that must be denied needs an explicit below-minimum count, which `reports.ts:496-502` otherwise rejects.
- The release sequence is script-only. `RELEASE_COMMANDS` (`scripts/release.ts:118-190`) runs validity-gates, validity-publish and nightly-gate; the ordering is asserted in `scripts/release-check.ts:84-98`; `dist/release.json` is written only when the collection is publishable (`release.ts:452-466`) and records validity and nightly blocks (`:497-514`); nothing serves `dist/` to the dashboard.
- Publication is a dry run. The CLI prints "publication approved; no artifact emitted by this dry-run CLI" (`cli.ts:291-294`) and exits 2 on refusal (`:285`).
- Test expectations are stale. `src/_astro/tests/evidence-card.test.ts:53`, `:61` and `:67` still assert "Release-ready" / "Not release-ready", which `ReleaseBadge` no longer renders (`evidence-card.tsx:46-55`); the Evidence column above is audited against source, not that suite.

## Proposed UX

- **Integrity desk -> Release tab (Guided Farm):** a Season report card with season id, a report-state chip (Drafted / Written - not published / Published) using icon + text, "V1-V9: 8 pass, 1 fail" and "Dominance: 4 of 4 seeds (minimum, default)" plus a link to the preconditions list. The desk currently has no such tab (`office-dialog.tsx:179-181`).
- **Preconditions list:** nine collapsible rows from `ValidityGateResult` - e.g. "V7 Dominance - fail - strategies=4; seeds=3; obviousRiskFreeDominant=false" - each with a state chip, the plain name from `GATE_NAMES` (`gates.ts:270-284`) and an evidence link; "missing verifier" is its own chip, never blank.
- **Dominance panel:** a seed meter "3 of 4 required seeds - 1 short", a source chip "Default count" or "Explicit 6", and one sentence on what dominance means; a below-minimum count cannot publish.
- **Publish dialog:** season, board rows and report reference, the gate summary, the dominance count, and a confirm disabled while a mandatory gate fails (`MANDATORY_GATE_IDS`, `gates.ts:287-298`); a secondary "Run as job" shows the same summary.
- **Denial banner:** "Publication blocked: V7 needs at least 4 dominance seeds; this report has 3." with a link to the dominance panel and "File a finding", rendering the server `reason` (`publish-gate.ts:81-95`) rather than re-deriving it.
- **Probe card:** a labelled test that sets an explicit count of 2 (not the default, which is 4), states the expectation ("publication must be denied by V7") and what a pass would mean ("a finding"), and restores in one action.
- **Report preview:** leaderboard and evidence sections with an amber "prose only - no gate statuses recorded" strip when validity is absent from the artifact.
- **Job detail:** for a `publish` job, the command, the gates it called and the dominance count it used, so an automated release cannot skip silently.
- **Empty state:** "No season report yet. Finish a seed-1 season to build one."
- Primary flow: (1) open the Season report card; (2) walk V1-V9; (3) read dominance against the minimum; (4) build and confirm gates are recorded; (5) probe with 2 seeds; (6) read the V7 denial; (7) restore, collect seeds and publish - or file a finding.

## Data and server needs

- Add `GET /api/seasons/:seasonId/validity` (and a run-scoped variant) returning `ValidityReleaseReport` verbatim - `publishable` plus `{ id, name, pass, evidence }` (`gates.ts:37-42`, `:265-268`) - plus dominance `{ strategies, seeds, minimumSeeds, source: 'default' | 'explicit' }` and report state `drafted | written | published`.
- Extend the season report route and `SeasonReportView` (`routes/seasons.ts:194-224`, `protocol.ts:374-381`) with `validity?`, `dominance?` and `catalogProvenance?`; the artifact already stores validity and provenance (`reports.ts:87-88`, `:618-629`).
- Add `POST /api/seasons/:seasonId/publish` or a `publish` job kind that calls `evaluatePublicationGate` (`publish-gate.ts:47`) and returns `{ allowed, reason, report, evidenceComplete }` (`:28-45`); extend `JobKind` (`protocol.ts:403`) and `src/_elysia/app/src/jobs/kinds.ts:58`, `:106`.
- Probe state is server-owned (create / restore on a copy); a failed attempt never edits the real report or its evidence.
- Findings post as `InboxEntryView` (`protocol.ts:1203-1213`) with the gate id and observed numbers in `details`; no seed or evidence paths reach the client, consistent with `assertPublicArtifactDisclosesNoSeed` (`reports.ts:628`).
- The release sequence should publish its outcome into the same projection rather than only `dist/release.json` (`release.ts:497-514`).

## Accessibility

- Keyboard path through precondition rows, dominance panel and dialog; focus returns to the originating row. The current tab strip is plain buttons (`RunDetail.tsx:89-100`), so the new surface should use tablist semantics with arrow keys.
- Gate states use icon + text; the state badge today encodes meaning only in its text label (`evidence-card.tsx:106-108`, `STATE_LABELS` `:20-26`), which is correct but should gain a glyph for scanability.
- Counts and seeds use tabular figures; `evidence-card.tsx` has no `tabular-nums` today, so "4 of 4" needs it; gate ids and report references are copyable.
- Reduced motion: no animation on the publication seal; the state change is textual and immediate (`src/_astro/src/styles/global.css:216` already honours `prefers-reduced-motion`).
- "Dominance seeds", "validity gate", "written" and "published" get first-use tooltips; no state is conveyed by colour alone.

## Player mental model and learnability

- **Prerequisites:** a season report summarizes a season; publication is a release action with preconditions; V1-V9 are validity gates; dominance evidence is more than one seed.
- **Likely misconception:** "Run artifacts verified" means publishable - the badge sits beside the outcome in the header (`evidence-card.tsx:79-85`) while the scoping paragraph is below it (`:90-94`); also "writing the report publishes it".
- **First success:** today the first honest success is reading the scoped badge and the five row meanings; the intended one - open the release tab and see V7 blocked - is unreachable because the surface does not exist.
- **Teaching order:** report -> gates -> dominance -> publish attempt -> denial.
- **Safe practice:** the dominance probe is a labelled attempt that cannot publish anything and restores in one action.

## Usability risks

- **The write path bypasses the gate** - prevention: the preconditions card shows whether the validity release report was called; `writeSeasonReport` already refuses a non-publishable validity (`reports.ts:597-601`), but that backstop is invisible; recovery: file a finding.
- **The badge is still trusted as publication approval** - prevention: keep the scope paragraph adjacent to the badge, add an aria/title "not a publication gate", and never style it like a success seal; recovery: open the release tab.
- **The default dominance count looks sufficient** - prevention: always show "n of 4" with source default/explicit and the zero margin, and disable publish below it; recovery: collect seeds and set an explicit count.
- **A written file reads as published** - prevention: distinct drafted / written / published chips and the CLI's dry-run note (`cli.ts:291-294`) surfaced in the UI; recovery: open the release status.
- **A prose-only report** - prevention: section completeness in the preview; recovery: rebuild and record gates.

## Emotional experience and pacing

- **Before:** skepticism - a season report is a story until its gates are shown; the five-row summary invites exactly that doubt.
- **During:** diligence, with editorial tension as V1-V9 are walked and the dominance count checked.
- **After:** confidence when the report publishes with a full gate summary; concern when the seam lets something through.
- **Peak and ending:** the peak is the publish attempt denied by V7; the ending is a published report or a filed finding.

## Juice and feedback moments

- **A gate row settles** (level 0-1, evidence surface): the row shows its id, verifier and state with no motion beyond a focus ring; reduced motion: same; sound: none.
- **Publication denied** (level 1-2): a calm amber banner naming the gate and shortfall, never a shake; reduced motion: static banner; sound: one low note, opt-in.
- **Season report published** (level 3, earned milestone): a static seal with the report reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see V1-V9 individually, or only the combined publication verdict?
- Is four the right dominance minimum, and should it vary with season length, given the default sits exactly on it?
- Should an explicit override below the minimum be possible at all, and who may use it?
- Does the season report or the release panel own validity - where does a reader expect each?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The release surface shows all V1-V9 statuses and the dominance seed count before publication.
- [ ] A below-minimum dominance count cannot publish, and the zero margin of the default is shown.
- [ ] Publication calls the validity release report, and a bypass is visible as a failure.
- [ ] A written report is never shown as published.
- [ ] A prose-only report is flagged before it can be published.
- [ ] The run-artifact badge is never the only publication signal on screen.

## Core dependencies (out of scope)

- The release commands and the release workflow are release authority (`scripts/release.ts:118-190`).
- Season leaderboard building, evidence collection and report writing are report authority (`src/farmbench/season/reports.ts`).
- The validity release report, the V1-V9 definitions and the V7 dominance minimum are validity authority (`src/farmbench/validity/`); the UI displays their verdicts.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The V1-V9 report never reaches the dashboard. `validityReleaseReport` (`gates.ts:559-568`) is called by `evaluatePublicationGate` (`publish-gate.ts:66`), `src/farmbench/validity/evidence.ts:379` / `:390` and `scripts/validity-gates.ts:144` / `:379` / `:665`; no file under `src/_elysia` imports it.
  - The season report route drops what the artifact can carry. `SeasonReport` has `validity` and `catalogProvenance` (`reports.ts:87-88`) and `writeSeasonReport` persists them (`:618-629`), but `/api/seasons/:seasonId/report` builds from attempts only (`src/_elysia/app/src/routes/seasons.ts:194-224`, `buildSeasonReport` at `:206`) and `SeasonReportView` exposes no validity, dominance or report state (`protocol.ts:374-381`).
  - No UI reads the season report. `getSeasonReport` (`client.ts:213`) has no caller, and `src/_astro/src/pages` contains ai, compare, game, index, play, runs, settings - no seasons page.
  - The five-row summary is run-artifact scope. Rows are manifest / archive / ranking / outcome / provenance (`validity-summary.ts:141-147`); `releaseReady` means all five pass (`:150`); `buildValiditySummary` is called only from the run-report route (`routes/runs.ts:584`).
  - The badge fix is honest but cosmetic relative to the seam. `ReleaseBadge` (`evidence-card.tsx:46-55`) and the paragraph (`:90-94`) now say publication is decided elsewhere, but nothing elsewhere is reachable from the dashboard, so the sentence points at an absent surface.
  - The badge lives only in the AI cockpit. `EvidenceCard` renders in the Run detail Report tab (`src/_astro/src/islands/RunDetail.tsx:558`, `:571`); the Guided Farm Integrity desk (`src/_astro/src/components/game/integrity-desk.tsx:190`) and its tab (`office-dialog.tsx:179-181`) have no release content.
  - The dominance premise is false at the default. The collector defaults to exactly 4 seeds (`exploits.ts:1033`), which is V7's minimum (`gates.ts:895`), so the default satisfies V7 with zero margin rather than failing it; a probe that must be denied needs an explicit below-minimum count, which `reports.ts:496-502` otherwise rejects.
  - The release sequence is script-only. `RELEASE_COMMANDS` (`scripts/release.ts:118-190`) runs validity-gates, validity-publish and nightly-gate; the ordering is asserted in `scripts/release-check.ts:84-98`; `dist/release.json` is written only when the collection is publishable (`release.ts:452-466`) and records validity and nightly blocks (`:497-514`); nothing serves `dist/` to the dashboard.
  - Publication is a dry run. The CLI prints "publication approved; no artifact emitted by this dry-run CLI" (`cli.ts:291-294`) and exits 2 on refusal (`:285`).
  - Test expectations are stale. `src/_astro/tests/evidence-card.test.ts:53`, `:61` and `:67` still assert "Release-ready" / "Not release-ready", which `ReleaseBadge` no longer renders (`evidence-card.tsx:46-55`); the Evidence column above is audited against source, not that suite.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
