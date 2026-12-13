# Release publication seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/10-release-publication-seam-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the V1-V9 release report and the publication gate exist and the release workflow calls them, but the dashboard has no release surface at all; its only "release-ready" badge comes from a five-row run-artifact summary and can be mistaken for publication readiness.

## What the prompt asks for

- A Season report card showing the gate summary, the dominance seed count and whether the report is drafted, written or published.
- A preconditions list walking V1-V9, each with id, plain name, state (pass / fail / missing verifier / not run) and an evidence link.
- A dominance panel with seeds collected against the minimum, the shortfall, and whether the count was default or explicit.
- A write path that records gate statuses and evidence, not prose only, and a preview warning when sections are missing.
- A distinct report state chip - drafted, written, published - never one ambiguous "done".
- A publish dialog that previews what will be published, the gate summary and the dominance count.
- A labelled probe with the default dominance count that V7 must deny, plus an explicit override control.
- A denial banner naming the failing gate and the shortfall, and a finding workflow when the seam lets something through.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Season report card with gate summary and dominance count | no | no | no | `src/_astro/src/islands/RunsScreen.tsx` renders the runs table and run detail only; `getSeasonReport` (`src/_astro/src/api/client.ts:213-215`) has no caller |
| V1-V9 preconditions with state and evidence | no | no | partial | `src/_astro/src/components/play/evidence-card.tsx:67-98` renders id / label / state / detail rows, but the rows are manifest, archive, ranking, outcome and provenance (`src/_elysia/app/src/validity-summary.ts:18-136`), not V1-V9 |
| Dominance panel: seeds versus minimum, shortfall | no | no | no | `evaluateDominance` (`src/farmbench/validity/gates.ts:889-899`) requires 4 strategies and 4 seeds; `collectDominanceEvidence` defaults to 4 (`src/farmbench/validity/exploits.ts:1033`); no surface shows either |
| Explicit override of the dominance count | no | no | no | No command-line or UI option below the minimum can pass V7; there is no override control to label |
| Report records gates and evidence, not prose | no | no | no | `validityReleaseReport` (`gates.ts:559-568`) returns results with evidence strings; consumed only by scripts (`scripts/validity-gates.ts:144`) and `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:47`) |
| Report preview with missing-section warning | no | no | no | `SeasonReportView` (`src/_elysia/app/src/protocol.ts:374-381`) carries totals, failures and leaderboard only - no validity |
| Distinct drafted / written / published states | no | no | no | `SeasonReportView.sealStatus` (`protocol.ts:377`) is `sealed` / `legacyUnsealed`, which is an archive seal, not a publication state |
| Publish dialog with preview and confirmation | no | no | no | No publish route or component exists in `src/_astro` or `src/_elysia` |
| Denial banner naming the gate and shortfall | no | no | no | `publish-gate.ts:81-84` composes `gates failed: V7,...`; that string never reaches a player |
| Probe with the default dominance count | no | no | no | No probe surface; the default count is exactly the V7 minimum, so the probe's premise needs an explicit below-minimum run |
| Finding workflow | no | no | no | No release finding action or inbox entry exists |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The V1-V9 report never reaches the dashboard. `validityReleaseReport` (`src/farmbench/validity/gates.ts:559`) is called by `scripts/validity-gates.ts:144`, `runSelfCheck` (`:379`) and `evaluatePublicationGate` (`publish-gate.ts:75`); no Elysia route imports it.
- The run report's `validity` is a local artifact summary with five rows and `releaseReady` = all five pass (`src/_elysia/app/src/validity-summary.ts:138-155`). `ReleaseBadge` (`evidence-card.tsx:41-50`) shows "Release-ready" for that, which is not the publication seam - a trust bug waiting to happen.
- `SeasonReportView` (`protocol.ts:374-381`) has no validity, dominance or report-state fields, even though the season report file can carry validity and a catalog provenance hash (`src/farmbench/season/reports.ts:363`, `:577-630`).
- The release sequence lives only in `RELEASE_COMMANDS` (`scripts/release.ts:118-190`) and the ordering assertion (`scripts/release-check.ts:89-99`); the Jobs surface shows `argvSummary`, `lastLogLine` and a day/phase progress (`src/_elysia/app/src/protocol.ts:412-430`, `src/_astro/src/islands/AIScreen.tsx:717,735-750`), never the gate entries.
- `dist/release.json` records the collection report, baseline gate and nightly blocked/reportHash (`release.ts:468-517`), but nothing serves `dist/` artifacts to the dashboard.
- V7's minimum is 4 seeds and the collector default is exactly 4 (`exploits.ts:1033`, `gates.ts:894-896`): the prompt's "default cannot satisfy V7" premise is not true here - the default sits exactly on the floor with zero margin, and no UI shows that.
- No publish, probe, override or finding action exists in `action-catalog.ts`, which exposes only in-game farming verbs.

## Proposed UX

- **Integrity desk -> Release tab, Season report card:** season id, a report-state chip (Drafted / Written - not published / Published) with icon + text, "V1-V9: 8 pass, 1 fail" and "Dominance: 4 of 4 seeds (minimum)" plus a link to the preconditions list.
- **Preconditions list:** nine collapsible rows - "V7 Dominance - fail - strategies=4; seeds=3; obviousRiskFreeDominant=false". Each row has a state chip, a one-line plain name and an evidence link; a "missing verifier" state is its own chip, never blank.
- **Dominance panel:** a seed meter "3 of 4 required seeds - 1 short", the source chip "Default count" or "Explicit 6", and a one-sentence explanation of what dominance means. A run below the minimum cannot be published.
- **Publish dialog:** what will be published (season, board rows, report reference), the gate summary, the dominance count, and a confirm that is disabled while any mandatory gate fails. A secondary "Run as job" choice shows the same summary.
- **Denial banner:** "Publication blocked: V7 needs at least 4 dominance seeds; this report has 3." with a link to the dominance panel and a "File a finding" action.
- **Probe card:** a labelled test that sets the dominance count to 2, states the expectation ("publication must be denied by V7") and what a pass would mean ("a finding"), with Restore in a persistent banner. Because the real default is 4, the probe must set an explicit below-minimum value and say so.
- **Report preview:** the leaderboard and evidence sections with a "prose only - no gate statuses recorded" amber strip when validity is absent.
- **Empty state:** "No season report yet. Finish a seed-1 season to build one."
- Primary flow: (1) open the Season report card; (2) walk V1-V9; (3) read the dominance count against its minimum; (4) build the report and confirm gates are recorded; (5) probe with 2 seeds; (6) read the V7 denial; (7) restore, collect more seeds and publish - or file a finding.

## Data and server needs

- Add `GET /api/seasons/:seasonId/validity` (and a run-scoped variant) returning the `ValidityReleaseReport` verbatim - `publishable` plus each `{ id, name, pass, evidence }` (`gates.ts:265-268`) - plus the dominance `{ strategies, seeds, minimumSeeds, source: 'default' | 'explicit' }` and a report state `drafted | written | published`.
- Add a `publish` job kind or `POST /api/seasons/:seasonId/publish` that calls `evaluatePublicationGate` (`publish-gate.ts:47-117`) and returns `{ allowed, reason, report, evidenceComplete }`; the client renders the verdict and never computes it.
- Extend `SeasonReportView` (`protocol.ts:374-381`) with `validity?: ValiditySummaryView`, `dominance?: {...}` and `catalogProvenance?`; the season report file already writes validity and provenance (`season/reports.ts:363`, `:619-622`).
- The dominance probe is server-owned state (create / restore) on a copy; a real report and its evidence are never edited by a failed attempt.
- Findings post as `InboxEntryView` entries with the gate id and observed numbers as primitive details; no seeds or evidence file paths reach the client.

## Accessibility

- Keyboard path through the preconditions list, dominance panel and publish dialog; focus returns to the originating row after the dialog closes.
- Gate states use icon + text, never color alone; every V-id is paired with a plain name ("V7 Dominance").
- Counts and seed numbers use tabular figures; gate ids and report references are copyable.
- Reduced motion: no animation on the publication seal - the state change is textual and immediate.
- "Dominance seeds", "validity gate", "written" and "published" get first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** a season report summarizes a season; publication is a release action with preconditions; V1-V9 are validity gates; dominance evidence is more than one seed.
- **Likely misconception:** "Writing the report publishes it" - and, from the current UI, "the 'Release-ready' badge means I can publish." Writing is not gating, and the run-artifact badge is not the publication seam.
- **First success:** open the report and see V7 blocked by a below-minimum seed count.
- **Teaching order:** report -> gates -> dominance -> publish attempt -> denial.
- **Safe practice:** the dominance probe is a labelled attempt that cannot publish anything and restores in one action.

## Usability risks

- **The write path bypasses the gate** - prevention: the preconditions card shows whether the validity release report was called; recovery: file a finding.
- **A "Release-ready" badge is trusted as publication approval** - prevention: rename or qualify the run-artifact badge ("Run evidence complete - not a publication gate"); recovery: open the release tab.
- **The dominance count looks sufficient** - prevention: always show "n of 4" and the source (default or explicit) and disable publish below it; recovery: collect more seeds.
- **A written file reads as published** - prevention: distinct drafted / written / published states with a plain "written - not published" chip; recovery: open the release status.

## Emotional experience and pacing

- **Before:** skepticism - a season report is a story until its gates are shown.
- **During:** diligence, with editorial tension as V1-V9 are walked and the dominance count is checked.
- **After:** confidence when the report publishes with a full gate summary; concern when the seam lets something through.
- **Peak and ending:** the peak is the publish attempt denied by V7; the ending is a published report or a filed finding.

## Juice and feedback moments

- **A gate passes** (level 1): the row settles with its id and verifier line; reduced motion: instant settle; sound: none.
- **Publication denied** (level 2): a calm amber banner naming the gate and shortfall; reduced motion: static banner; sound: one low note, opt-in.
- **Season report published** (level 3): a static seal with the report reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see V1-V9 individually, or only the combined publication verdict?
- Is four the right dominance minimum, and should it vary with season length?
- Should an explicit override below the minimum be possible at all, and who may use it?
- What belongs in a season report versus the release panel - where does a reader expect each?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The release surface shows all V1-V9 statuses and the dominance seed count before publication.
- [ ] The default dominance count cannot satisfy V7 with zero margin hidden, and a below-minimum count cannot publish.
- [ ] Publication calls the validity release report, and a bypass is visible as a failure.
- [ ] A written report is never shown as published.
- [ ] A prose-only report is flagged before it can be published.

## Core dependencies (out of scope)

- The release commands and the release workflow are release authority.
- Season leaderboard building, evidence collection and report writing are report authority.
- The validity release report, the V1-V9 definitions and the V7 dominance minimum are validity authority; the UI displays their verdicts.
