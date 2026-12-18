# Release publication seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/10-release-publication-seam-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The dashboard already shows the *shape* of a publication seam: an honest publishable/not-publishable badge with a reason, a missing-gate banner, a V1–V13 gate ladder with state/verifier/evidence rows, run-artifact rows, a "Not in this run record" section, and an evidence-completeness checklist with present/passing/missing/failing counts and a named release step (`src/_astro/src/components/play/release-panel.tsx:143-328`, `src/_astro/src/components/play/evidence-card.tsx:611-737`). It tells the truth about the gap: no release report is attached (`src/_elysia/app/src/routes/runs.ts:727`), so `buildValidityRelease` returns "No release report is stored with this run, so V1–V13 cannot be decided here" (`src/_elysia/app/src/validity-summary.ts:579-613`). There is **no publication surface**: no report picker, no V1–V9 walk, no dominance stepper or shortfall, no labelled probe, no Publish action and no drafted/written/published states. Re-audit finding: the current ladder is V1–V13, not V1–V9; V7 is "Dominance" and V11 is "Nightly harness and baseline" (`validity-summary.ts:77-91`), so the prompt's V7-dominance expectation needs re-indexing against the current gate set.

## What the prompt asks for

- **See the preconditions:** the release command surface and everything publication requires.
- **Route the commands:** release commands are registered and reachable from a seed-1 run.
- **Build on settled results:** the season leaderboard consumes settled, rankable results only.
- **Collect the evidence:** the report includes each gate status and the dominance seed count.
- **Record, not prose:** writing the report stores gates and evidence, not just a narrative.
- **Call the gate:** the report/release path actually calls the validity release report.
- **Probe the default:** the default dominance count cannot satisfy V7 without an explicit override.
- **Fail closed:** publication denied with the failing gate and shortfall named.
- **Surfaces:** Runs page Season report card, release-panel preconditions, Integrity desk Release seam row; brief Manual/AI views.
- **Controls:** whole-number dominance stepper bounded by minimum and maximum, labelled seeds, default/explicit marker; report picker by season/state, gate list filterable with failing gates first.
- **Feedback:** written is not published; missing verifier never reads as pass; Publish dialog restates gate summary and dominance before confirmation; receipt keeps them after.
- **Accessibility:** V-ids paired with plain names, tabular counts, 360 px stacked rows, bottom-sheet dialog, 44 px targets, axe clean.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Publication preconditions card | partial | partial | no | Release panel with gate ladder and missing-gate banner (`release-panel.tsx:143-211`) |
| Gate list with states and names | partial | partial | no | V1–V13 rows with label, state, verifier, evidence (`validity-summary.ts:77-111`, `:547-572`; `release-panel.tsx:39-87`) |
| V7 dominance gate | partial | partial | no | "Dominance" verifier "dominance sweep" (`validity-summary.ts:85`, `:104`); sweep rows not published (`release-evidence.ts:64-69`) |
| Dominance seed count / shortfall | no | no | no | No stepper or count surface; V7 has an id and verifier only |
| Evidence completeness checklist | yes | partial | no | Present/passing/missing/failing with wiring step (`evidence-card.tsx:611-737`, `validity-summary.ts:468-521`) |
| "Release consults completeness" | partial | partial | no | Badge and note (`evidence-card.tsx:623-632`, `validity-summary.ts:513-518`) |
| Report state (drafted/written/published) | no | no | no | No report object or state chip in the dashboard |
| Report picker by season/state | no | no | no | No picker; run report is fetched by run ref (`routes/runs.ts:708-732`) |
| Build report action | no | no | no | No build control; `EvidenceCard` only offers Download JSON (`evidence-card.tsx:830-846`) |
| Labelled publish probe | no | no | no | Probe families are gameplay actions (`integrity-plan.ts:334-376`) |
| Publish action and confirmation dialog | no | no | no | No publish route or button; `RunDetail.tsx:675-691` renders the panel read-only |
| Denial naming gate and shortfall | partial | no | no | Generic reason names failing/not-evaluated ids (`validity-summary.ts:592-600`, `release-panel.tsx:154-175`) |
| "Missing verifier" never a pass | partial | partial | no | State vocabulary includes `missing-verifier`/`not-evaluated` (`release-panel.tsx:19-26`) |
| Receipt kept in place | partial | partial | no | Evidence drawer and "not in this run record" list persist (`release-panel.tsx:249-268`, `:294-325`) |
| Finding attached to run | no | no | no | Findings cover NAV/cash/ids (`integrity-plan.ts:647-...`), not release-seam gaps |

## Gaps

- **No publication surface at all.** Release commands live in CLI/release tooling; the dashboard has only a read panel (`RunDetail.tsx:675-691`) and no publish route in `api/generated/index.ts`.
- **V1–V13, not V1–V9.** The prompt's gate numbering is stale; V7 is still "Dominance" (`validity-summary.ts:85`) but V11 is the baseline/nightly gate (`:89`), so any walk must follow the current ladder.
- **No dominance evidence.** "Dominance sweep rows and their margins" are not published (`release-evidence.ts:64-69`); there is no seed count, minimum or stepper.
- **No report object or states.** There is no drafted/written/published distinction and no report picker; writing a report cannot be confused with publishing one because neither exists on screen.
- **The gate is never called by the dashboard.** `runs.ts:727` omits the release report, so every gate is `not-evaluated` (`validity-summary.ts:555-562`) and the reason says so (`:594-595`).
- **No probe or denial rehearsal.** A default-dominance probe cannot be run; the generic missing-gate banner lists ids, not shortfalls (`release-panel.tsx:161-175`).
- **No receipt with numbers.** The panel keeps a static "not published" list rather than an attempt receipt with gate summary and dominance count in the same order (`release-panel.tsx:249-268`).
- **No glossary terms.** Dominance seeds, validity gate, written and published are undefined; the glossary defines gameplay terms (`glossary.ts:979-1002`).

## Proposed UX

- **Keep the Release panel as the precondition surface; add the missing command layer.** Add a Season report card on Runs with a report picker by season and state ("written — not published"), a Build action, and a three-state chip (`drafted / written / published`). Reuse the action-dialog + receipt pattern from the game surfaces (`action-dialog.tsx`, `evidence-drawer.tsx:218`).
- **Preconditions list:** walk V1–V13 with plain names beside ids, states `pass / fail / missing verifier / not run`, and an evidence link; sort failing and missing-verifier gates first. The existing completeness table (`evidence-card.tsx:662-727`) already demonstrates the present/passing split — reuse it.
- **Dominance panel:** "2 of 4 required seeds" with the shortfall named and a `default` vs `explicit` marker. A whole-number stepper is bounded below by the V7 minimum and above by the configured maximum, unit-labelled "seeds", prefilled with the current count.
- **Labelled probe:** "Test: publish with the default dominance count" — separate from Publish, reversible, and explicitly unable to publish. A persistent banner states the shortfall it is testing.
- **Publish dialog:** restate report state, the V1–V13 summary and the dominance count against its minimum above Confirm. A denial names the gate and shortfall ("V7 needs at least 4 dominance seeds; this report has 2") and links to the Dominance panel; a success shows the report reference and the gate summary it carried.
- **Receipt in place:** keep the attempt outcome, gate summary and dominance count on the card until dismissed, never reduced to a toast. Use the same numbers in the same order in dialog, denial and receipt.
- **Primary flow:** open Season report → walk gates → inspect dominance → build report → run default probe → attempt Publish → read denial → collect seeds or set explicit count → Publish → read receipt or file finding.

## Data and server needs

- Register and expose release commands (build report, set dominance seeds, probe, publish) scoped to finished seed-1 runs; none exists in the current API (`api/generated/index.ts`).
- Attach the stored release report to the run and pass it to `buildValidityRelease(summary, release)` (`runs.ts:727`, `validity-summary.ts:579-613`) so gates can pass/fail and a publishable verdict can be real.
- Project a dominance view with seeds collected, V7 minimum and shortfall; the sweep is currently tooling output not stored with the run (`release-evidence.ts:64-69`).
- Persist report state and the gate summary actually used at publication, with a timestamp so a cached summary cannot be republished after a rebuild.
- Expose a practice-scoped publish probe returning the denial reason and a finding id.
- Privacy: report references and gate ids are operator metadata; seeds must never be echoed — baseline digests show the right pattern (`baseline-evidence.ts:19`, `:45-47`).

## Accessibility

- Keyboard path through preconditions list, dominance panel, report picker and publish dialog; focus returns to the originating row.
- Gate states use icon + text; every V-id is paired with a plain name ("V7 — dominance"); counts use tabular figures.
- Reduced motion: no animation on the publication seal; the state change is textual and immediate.
- First-use tooltips and glossary entries for dominance seeds, validity gate, written and published.
- 360 px: V1–V13 rows stack to one line per gate and the publish dialog opens as a bottom sheet with no horizontal overflow; Publish and Probe are 44 px.
- Axe clean with the publish dialog open; dialog names match visible labels and gate state is a word beside the icon.

## Player mental model and learnability

- **Prerequisites:** a season report summarizes a season; publication is a release action with preconditions; V-gates are validity checks; dominance evidence is more than one seed.
- **Likely misconception:** "Writing the report publishes it." Writing is not gating; publication needs the validity report and enough dominance seeds.
- **First success:** open the report and see V7 blocked by the default seed count.
- **Teaching order:** report → gates → dominance → publish attempt → denial.
- **Safe practice:** the dominance probe is a labelled attempt that cannot publish anything.

## Usability risks

- **The write path bypasses the gate** — prevention: preconditions card shows whether the validity release report was called; recovery: file a finding.
- **The default dominance count looks sufficient** — prevention: show "2 of 4" and disable Publish; recovery: set an explicit count after collecting seeds.
- **A written file reads as published** — prevention: distinct drafted/written/published states; recovery: open the release status.
- **The report is prose only** — prevention: section-completeness check in the preview (`evidence-card.tsx:611-737`); recovery: rebuild and record gates.
- **Override accepts fewer seeds than V7 requires** — prevention: field bounded below by the minimum with inline shortfall; recovery: denial links back with the entered count preserved.
- **A cached gate summary is republished** — prevention: summary shows when computed and recomputes on rebuild; recovery: the published reference records the summary actually used.

## Emotional experience and pacing

- **Before:** skepticism — a season report is a story until its gates are shown.
- **During:** editorial tension as V1–V13 are walked and the dominance count is checked.
- **After:** confidence when the report publishes with a full gate summary; concern when the seam lets something through.
- **Peak and ending:** the publish attempt denied by V7 with a precise shortfall; the ending is a published report or a filed finding. Evidence surfaces stay level 0–1; a publication seal is a rare level-2 milestone, never a festival.

## Juice and feedback moments

- **A gate passes** (level 1): the row settles with id and verifier; reduced motion: instant; sound: none.
- **Publication denied** (level 2): a calm amber banner with gate and shortfall; reduced motion: static; sound: one low note, opt-in.
- **Season report published** (level 2, milestone stamp): a static stamp with the report reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see V1–V13, or only the combined publication verdict?
- Is four the right dominance minimum, and should it vary with season length?
- Should an explicit override exist at all, and who may use it?
- What belongs in a season report versus the release panel — where does a reader expect each?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The report shows all V1–V13 statuses and the dominance count before publication.
- [ ] The default dominance count cannot satisfy V7 without an explicit override.
- [ ] Publication calls the validity release report, and a bypass is visible as a failure.
- [ ] A written report is never shown as published.
- [ ] A prose-only report is flagged before it can be published.
- [ ] No raw gate id or report path appears without a plain name.
- [ ] The dominance field is bounded, labelled "seeds" and never silently below the minimum.
- [ ] The publish dialog shows gate summary, dominance and report state before confirmation, and the receipt keeps them.
- [ ] At 360 px the preconditions list and publish dialog have no horizontal overflow, 44 px targets and are axe clean.

## Core dependencies (out of scope)

- The release commands and release workflow are release authority; the UI can display only the commands exposed to it.
- Season leaderboard building, evidence collection and report writing are report authority (`sessions/leaderboard.ts:71-134`).
- The validity release report, the V1–V13 definitions and the V7 dominance minimum are validity authority (`validity-summary.ts:77-111`).
- Whether the gate is wired into publication is server/CLI wiring; until it is, the UI must keep saying "not evaluated" rather than inventing a verdict.
