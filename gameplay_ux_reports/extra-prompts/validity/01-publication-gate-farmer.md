# Publication-gate farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/01-publication-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported, and only as a display: the Run detail Report tab renders an honest V1-V13 ladder with state chips, conditional markers on V10-V12, a static verifier name, a per-gate Evidence drawer, a missing-gate banner and a long "not in this run record" list, and it never claims more than its rows prove (`release-panel.tsx:143-328`). But the route feeds the ladder no release report (`runs.ts:727`), so every gate is permanently `not-evaluated` with a fixed reason (`validity-summary.ts:592-600`), and there is no publish attempt, verifier probe, restore or receipt anywhere in the dashboard - `farmbench publish` is a dry run that emits nothing (`cli.ts:275-313`). The prompt's core loop (assemble, probe, attempt, read denial, restore, retry) cannot be performed, so the panel currently teaches the player to be skeptical and then gives them nothing to test the skepticism on. This is an evidence surface, so the correct target is Functional -> Reliable with juice 0; the problem is function, not flourish.

## What the prompt asks for

- **Know the gate set:** see which checks exist, which are independent, and which are self-attested.
- **Assemble evidence from a real season:** the artifacts the gates consume come from playing a fixed seed, not from a hand-written report.
- **Watch a verifier be wired:** an independent verifier result is injected, not assumed.
- **Deliberately remove one:** null a verifier result and see whether publication is actually withheld.
- **Read the release report:** the aggregate says exactly why publication is denied when it is.
- **Publish or don't:** the attempt genuinely fails closed through the player-visible path.
- Surfaces: the Runs page release panel, the Compare view, the Integrity desk and the run report's gate section; Manual gets brief release and validity forms; the AI cockpit's run detail shows gate ids and verifier states.
- Controls: the gate picker lists plain check names with their state, never bare ids; Publish is one primary button labelled with what it will do; the probe is visually separate from it.
- Defaults: the probe defaults to the gate with the weakest verifier and is always marked "test"; the evidence viewer labels each artifact's source.
- Feedback: the gate table states what is missing before an attempt; afterwards either a published seal with the run reference or the denial with the missing gate ids - kept in place as a receipt, with the next step beside it.
- Never hide an absent verifier, a cosmetic gate, or an aggregate that does not match its rows; mark self-attested gates and hand-supplied artifacts.
- Failure states: a blocked publication opens the gate list; a hand-supplied artifact is marked and re-runnable; an aggregate that says pass while V4 has no verifier is a finding, not a retry.
- Accessibility: keyboard through the table and drawers; state as icon plus text; tabular copyable ids; a static seal under reduced motion; at 360 px one card per gate with no horizontal scroll; the denial banner is a live region that takes focus; the probe and Publish have distinct accessible names.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate set: which checks exist, which are independent, which self-attested | partial | partial | no | All 13 rows render with a state chip and V10-V12 are marked `conditional` (`release-panel.tsx:36-37`, `:55-59`, `:205-207`); verifier classes are a static map (`validity-summary.ts:97-111`); `buildReleaseGates` only emits pass/fail/not-evaluated, so `self-attested` and `missing-verifier` never appear for V gates (`validity-summary.ts:547-572`, `protocol.ts:308-317`). The CLI prints the same `{id,name,pass,evidence}` results (`gates.ts:40-46`, `cli.ts:294-306`). |
| Evidence assembled from a finished season | partial | no | no | Run artifacts (manifest, archive, ranking, outcome, provenance) are derived and verified from the run record (`validity-summary.ts:113-273`, `runs.ts:151-167`); no release evidence bundle is stored with the run (`validity-summary.ts:73-74`) and there is no assemble action. |
| Watch a verifier be wired / inject a result | no | no | no | Only a static verifier name is shown (`validity-summary.ts:97-111`); neither the UI (`runs.ts:707-734`) nor the CLI (`cli.ts:275-313`) has an injection point. |
| Deliberately remove one verifier result | no | no | no | No probe control exists, and `ValidityGateResult` carries no verifier field that could be nulled (`gates.ts:40-46`). |
| Aggregate that says exactly why publication is denied | partial | partial | no | Publishable badge, reason and missing-id chips (`release-panel.tsx:154-175`); with no report attached the reason is always "No release report is stored with this run" and all 13 ids are missing (`validity-summary.ts:592-600`, `:605-607`). The CLI prints `decision.reason` with the report (`cli.ts:287-306`). |
| Attempt publication through the visible path | no | partial | no | `farmbench publish` evaluates the gate but is an explicit dry run that returns the decision with `emitted: false` (`cli.ts:275-313`, `:297-302`); the dashboard has no POST route or button (`runs.ts:707-734`). |
| Release panel on the Runs page | yes | yes | no | The Run detail Report tab renders `<ReleasePanel>` beside the run report (`RunDetail.tsx:673-696`); the AI cockpit only links to the transcript tab (`AIScreen.tsx:714-718`). |
| Release evidence in Compare | no | no | no | Compare renders run pickers, NAV/cash side cards and the NAV chart only (`CompareScreen.tsx:66-104`, `:123-204`, `:211-257`). |
| Release card in the Integrity desk | no | no | no | The desk has Boundaries/Records/Money/Lens tabs (`integrity-desk.tsx:1345-1351`); its probes are engine-integrity probes (`:1923-1940`), not release verifiers. |
| Gate row expands to evidence and verifier | partial | partial | no | Each row opens the Evidence drawer with gate, state, verifier name, artifact, detail, evidence and per-gate not-published entries (`release-panel.tsx:89-136`, `:294-325`); no verifier result is shown (`protocol.ts:308-325`). |
| Plain check name leads; id only in expanded detail | no | no | no | The row header is `row.id` (`release-panel.tsx:50-52`); the CLI also keys results by id (`cli.ts:294-306`). |
| One-line consequence per gate | no | no | no | No consequence field on `ValidityGateRowView` (`protocol.ts:308-325`) and no consequence copy in the row (`release-panel.tsx:48-86`). |
| Artifact provenance: produced by run vs supplied by hand | partial | partial | no | The drawer derives one provenance chip from the row id - an evaluated V id becomes "supplied by hand" (`release-panel.tsx:305-313`); run-artifact rows show their `artifactRef` (`:233-235`). No per-artifact source list exists. |
| Denial banner and in-place receipt | partial | no | no | A `role="status"` warning lists missing ids before any attempt (`release-panel.tsx:161-175`); there is no attempt, receipt, retry action or focus move. |
| Empty state for no run selected | no | no | no | The panel exists only inside a selected run's Report tab (`RunDetail.tsx:186-206`, `:673-713`). |
| 360 px: one card per gate, no horizontal scroll | no | no | no | The five-column table is wrapped in `overflow-auto` (`release-panel.tsx:180-210`), so horizontal scrolling is the designed behaviour. |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

Resolved since the last run: none of the release gaps raised by the previous report is closed. The two decisive call sites are unchanged - the release route still calls `buildValidityRelease(summary)` with no report (`runs.ts:727`), and the gate table still leads with `row.id` (`release-panel.tsx:50-52`). Supporting detail did change: V10-V12 are now marked `conditional` (`release-panel.tsx:36-37`, `:55-59`), each gate row states how many of its evidence items are not published (`:60-65`) and repeats them in the drawer (`:124-135`), and the catalog register now appears as an advisory the publication gate does not consume (`:270-292`). Those additions improve honesty but do not close a single previous finding.

- **[Critical] The gate ladder can never decide a gate.** The release route builds the summary and then calls `buildValidityRelease(summary)` without the release report (`runs.ts:727`), even though the builder and its tests support a second argument (`validity-summary.ts:579-614`, `tests/validity-summary.test.ts:180-203`). With no report, `buildReleaseGates(undefined)` returns thirteen `not-evaluated` rows (`validity-summary.ts:547-572`), the reason is the fixed "No release report is stored with this run" (`:592-600`), and the V9 security verdict is hardcoded `not-evaluated` with a fixed detail (`runs.ts:188-194`). A stored release report exists on disk after a release workflow - `dist/release.json` carries `validity.report` and `verifiersSatisfied` (`scripts/release.ts:18`, `:495-510`, `:520-525`) - but no route reads it.
- **[Critical] There is no publication attempt, verifier probe or restore in the player-visible path.** The only release route is a GET (`runs.ts:707-734`), the client exposes only `getRelease` (`client.ts:219-222`), and the only publication verb is `farmbench publish`, which evaluates the gate and then returns `emitted: false` with the note "publication approved; no artifact emitted by this dry-run CLI" (`cli.ts:275-313`, `:299-301`). The engine side has the real decision (`publish-gate.ts:63-114`) but no artifact and no probe. The core loop steps 4-6 - null a verifier, attempt, restore - have no control anywhere.
- **[High] A verifier is a name, never a result, and "missing verifier" is unreachable.** `ValidityGateResult` is `{id, name, pass, evidence}` only (`gates.ts:40-46`), while the UI's `verifierClass` comes from a static map (`validity-summary.ts:97-111`) and is repeated verbatim in the drawer (`release-panel.tsx:97-100`). The protocol declares `missing-verifier` and `self-attested` states (`protocol.ts:308-317`), but `buildReleaseGates` never returns either for a V gate (`validity-summary.ts:553-571`); the only `self-attested` producer is the run-artifact ranking row (`:181-191`). So the state the whole prompt is about cannot be rendered even if a report were attached.
- **[High] The gate table is id-first and has no consequence.** The row header is the gate id (`release-panel.tsx:50-52`) and the plain check name is a second cell (`:53-54`), inverting the prompt's explicit "plain check name leads; ids only in expanded detail". `ValidityGateRowView` has id, label, state, detail, verifierClass, evidence and artifactRef - no consequence (`protocol.ts:308-325`), so a red row never says what it withholds (score, archive trust, ranking, publication).
- **[High] The denial has no receipt, no focus target and no next step.** The banner is a pre-attempt `role="status"` warning (`release-panel.tsx:161-175`), not the result of an attempt; nothing moves focus to it, nothing records a verdict in place, and there is no Retry, Copy ids or per-row next step. Because the attempt does not exist (see Critical above), the player can never see the prompt's peak: a publication request that is genuinely refused with the missing gate named.
- **[Medium] At 360 px the gate table scrolls horizontally instead of becoming cards.** The wrapper is `overflow-auto` (`release-panel.tsx:180`) around a five-column table (`:186-210`) with long verifier strings and a badge column; there is no responsive card variant and no `hidden md:table-cell` treatment.
- **[Medium] Thirteen identical "Evidence" buttons.** Every row's button has the accessible name "Evidence" (`release-panel.tsx:80-84`); a screen-reader button list gives thirteen indistinguishable entries with no gate id or check name.
- **[Medium] No release surface in Compare, the Integrity desk or the AI cockpit.** Compare shows only the NAV chart and side cards (`CompareScreen.tsx:66-204`), the Integrity desk shows game-state chains and engine probes (`integrity-desk.tsx:1226`, `:1345-1351`, `:1923-1940`), and the AI cockpit links to the transcript tab rather than a gate view (`AIScreen.tsx:714-718`). The prompt names all three surfaces.
- **[Medium] Absence dominates the panel.** The "Not in this run record" section renders all 16 static entries on every run (`release-panel.tsx:249-268`, `release-evidence.ts:20-130`), on top of per-row "N evidence items not published" counts (`release-panel.tsx:60-65`) and drawer repeats (`:124-135`). Honesty is right; the hierarchy spends more space on what does not exist than on the one thing that does.
- **[Medium] No publication state or seal - the badge conflates "approved" with "published".** `publishable` is a badge plus a reason string (`release-panel.tsx:154-159`); there is no published seal with a run reference, no distinction between a gate that would allow publication and a result that was published, and no publication record to render one from (`cli.ts:299-301`).
- **[Medium] The completeness aggregate can say "complete" while a row fails.** `buildEvidenceCompleteness` sets `complete: release?.publishable === true && missingIds.length === 0` (`validity-summary.ts:512`) but never consults `failingIds` (`:509-511`). A report that marks V8 failing but still claims publishable would render "complete" over a failing row - a trust bug that becomes reachable as soon as the route attaches a report.
- **[Medium] No test names the nulled-verifier behaviour.** The existing tests cover a failing gate (`tests/validity-summary.test.ts:191-203`, `tests/release-panel.test.ts:106-119`) and the no-report case (`tests/validity-summary.test.ts:156-168`), but none nulls a verifier and asserts publication is withheld with that gate named. `missing-verifier` appears only in EvidenceCard fixtures (`tests/evidence-card.test.ts:75-114`).
- **[Low] The drawer's provenance label would mislabel evaluated V-gate evidence.** Any V row that is not `not-evaluated` is stamped "supplied by hand" (`release-panel.tsx:305-313`), although V-gate evidence is produced by the validity tooling, not a person. It is unreachable today only because every V gate is not-evaluated.
- **[Low] State is text-only and gate ids are neither tabular nor copyable.** The state is a text badge with no icon (`release-panel.tsx:72-76`), the id is monospace but has no tabular figures or Copy action (`:50-52`), and the drawer's Copy actions only cover `artifactRef` (`:315`, `evidence-drawer.tsx:289-295`).
- **[Low] Two different totals appear side by side without a legend.** The ladder shows 13 gates (`release-panel.tsx:177-178`) while the completeness card counts 10 mandatory sections (`validity-summary.ts:477-478`, `gates.ts:325-336`), with V10-V12 conditional. Each section explains itself, but the player sees "13" and "0 of 10" on the same tab.

## Proposed UX

- **Gate ladder, restructured:** each row leads with the plain check name and a state icon plus word; the id sits in a monospace chip after the name and repeats in the drawer title. Columns: Check, State, Verifier (name plus result), Consequence, Evidence. Keep the existing conditional marker on V10-V12.
- **One-line consequence per gate,** from a static map: V1 "withholds ranking when the seed set or a fairness knob is not pinned", V3 "blocks the archive from being trusted", V9 "blocks publication when the tool boundary or secret scan fails", V10 "blocks a one-run leaderboard". A red row then means something without opening it.
- **Release summary bar:** "13 gates - 0 evaluated - 13 not evaluated" beside the badge and reason; when a report is attached, "9 pass - 1 fail - 3 not evaluated" with the missing ids in full. Expand the aggregate to its rows rather than printing a separate truth.
- **Attach the report before anything else:** the route reads the stored release report and passes it to `buildValidityRelease` (`runs.ts:727`), so the panel can show a pass, a fail, a missing verifier or a self-attested gate instead of thirteen identical unknowns. If no report exists, say so once, with the exact command that produces it, instead of listing 16 absences.
- **Evidence assembly card:** "Assemble evidence from this run" lists each expected artifact with a provenance chip - produced by the run, supplied by hand, absent - and a link to the artifact row (`release-panel.tsx:213-247`). It never marks a hand-supplied file as run evidence.
- **Labelled probe (practice runs only), separate from Publish:** "Test: remove one verifier result" with a gate picker that defaults to the weakest verifier (no result or the only static one). While active, a persistent banner reads "Test probe active: V4 verifier result removed. Publication will be denied." and the affected row is marked `test - not a real verdict`. Restore is one action and clears both markers.
- **Attempt publication:** one primary button whose label says what it will do ("Check publication for this run"). The reason stays written under it when it is blocked, so it is never disabled without a reason. On attempt, keep an in-place receipt: either the seal with the run reference and date, or a denial card naming the missing gate ids, the aggregate reason and one next step per row, with Copy ids and Retry after fixing.
- **If the dashboard cannot run the gate, say so in place:** show the exact `farmbench publish --evidence <path>` command and the file it reads rather than a button that pretends. A dry-run receipt is still a receipt if it is labelled as one.
- **Compare strip:** a compact release row per side - publishable state and missing gate ids - above the NAV chart; no combined rank.
- **Integrity desk card:** the probe and its banner live here next to the existing engine probe families (`integrity-desk.tsx:1923-1940`), because the probe is an operator test, not a publication.
- **AI cockpit:** the run detail keeps the gate ids and verifier states in a compact list, linking to the Report tab rather than duplicating the ladder.
- **Empty state:** "No run selected. Finish a run to assemble its release evidence." whenever the Runs page has no run open or the Report tab has no release payload.
- **Primary flow:** open Report -> read the ladder -> expand one gate -> assemble evidence -> run the labelled probe -> attempt publication -> read the denial -> restore -> retry -> read the seal or file the finding.

## Data and server needs

- **Attach the release report in the shared summary builder.** `validitySummaryFor` is used by both `/report` and `/release` (`runs.ts:143-196`, `:672-679`, `:719-726`) and never passes `release` into `buildValiditySummary` (`:168-195`) or `buildValidityRelease` (`:727`). Reading the stored report there fixes the ladder, the V9 verdict and the EvidenceCard completeness in one place. The source already exists as `dist/release.json` (`scripts/release.ts:495-510`, `:520-525`) and `dist/validity-evidence-collection.json` (`:18`); the server needs to serve or copy it per run.
- **Carry the verifier in the release projection.** Either extend `ValidityGateResult` (`gates.ts:40-46`) with a structured verifier field (`name`, `present`, `result: pass | fail | unavailable | not-run`) or map it in `ValidityReleaseInput` (`validity-summary.ts:60-68`). Do not parse the evidence prose for "verifier missing".
- **Carry a consequence per gate.** A static id -> consequence map in the server or the client, exposed on `ValidityGateRowView` (`protocol.ts:308-325`).
- **A probe endpoint scoped to practice runs** that returns a clearly labelled simulated state (`missing-verifier`, `probe: true`, the gate id) and a restore endpoint that clears it. It must never touch the real evidence file or force a production failure; the response must distinguish "test" from a real verdict.
- **A publication-attempt endpoint** backed by `evaluatePublicationGate` (`publish-gate.ts:63-114`) with its verifiers and profile, or an explicit decision to keep it CLI-only and show the exact command. If it returns a verdict, it also needs a publication record with a run reference so the seal is not decorative; the CLI currently emits none (`cli.ts:299-301`).
- **Per-artifact provenance** on the evidence assembly card: run-produced, hand-supplied or absent, using the artifact ref already on the row (`protocol.ts:323-324`).
- **Compare needs a release row per side;** the compare route already resolves both run refs.
- **Fix `complete` to include failing rows:** `failingIds.length === 0` in `validity-summary.ts:512`, so the aggregate cannot contradict its own rows.
- **An empty-state payload:** distinguish "no run selected" from "run selected, no release report" in the release response.

## Accessibility

- The gate table is a real table with a caption (`release-panel.tsx:182-184`) - keep it; it is the right base.
- **Unique names:** each row's Evidence button must be "Evidence for V4 - Rule and scoring correctness", not thirteen times "Evidence" (`release-panel.tsx:80-84`).
- **State is icon plus text,** never colour alone: the badge already carries words (`release-panel.tsx:72-76`), but there is no icon and no distinct shape for `missing-verifier` versus `self-attested` versus `not-evaluated`.
- **Denial is a live region that takes focus:** after an attempt, move focus to the receipt (`role="alert"` or `status` with `tabIndex={-1}`), keep the missing ids in the accessible text, and provide Copy ids. Today the warning is `role="status"` but nothing focuses it (`release-panel.tsx:161-175`).
- **Distinct names for the probe and Publish:** "Test: remove one verifier result" versus "Check publication for this run"; the probe must not be adjacent-confusable with Publish.
- **Ids and counts are tabular and copyable:** add `tabular-nums` and Copy actions for gate ids, hashes and counts; the drawer's Copy covers only artifact refs (`evidence-drawer.tsx:289-295`).
- **360 px:** replace the `overflow-auto` table (`release-panel.tsx:180`) with one card per gate - name, state, consequence - and the id in a disclosure; no horizontal scroll.
- **Reduced motion:** the seal must be a static stamp with no animation; currently there is no seal, so this is unverified static rather than satisfied.
- **Keyboard and drawer:** rows are reached through the Evidence buttons; the drawer is a base-ui Dialog (`sheet.tsx:2`) with Escape and focus return, but focus return to the specific row is unverified static.
- **Axe:** with a gate expanded and a denial shown, no serious or critical violations - unverified static; no browser run was made.

## Player mental model and learnability

- **Prerequisites:** the player knows a benchmark produces a score, evidence and a release, and that some checks are decided by an independent verifier rather than by the run itself.
- **Likely misconception:** "not publishable" means the run failed. Today the badge is always `not publishable` because nothing was evaluated (`validity-summary.ts:592-600`), so the panel must say "cannot decide - no report" differently from "denied - these gates failed".
- **Second misconception:** a green aggregate means every gate passed. The aggregate must expand to its rows, and a conditional gate (V10-V12) must say whether it applied.
- **First success:** expanding one gate and following its verifier to an artifact - seeing that V3's verdict comes from the archive verifier, not from a flag.
- **Teaching order:** what a gate is -> its evidence -> who verifies it -> the aggregate -> a denial -> the seal.
- **Safe practice:** the probe is a labelled test action on a practice copy of the run; nothing real is published and the real evidence file is never modified.

## Usability risks

- **The permanent "not publishable" is read as a failure the player caused** - prevention: separate "not evaluated" from "failed" in the badge and copy; recovery: link the exact command that produces a report.
- **A green aggregate hides a missing verifier** - prevention: every aggregate expands to its rows and a missing verifier is its own state in words; recovery: the denial lists the missing ids.
- **A hand-supplied artifact passes as run evidence** - prevention: provenance on every artifact, with the drawer saying produced-by-run versus supplied-by-hand; recovery: re-run the season to produce it.
- **The probe is left active and read as a real failure** - prevention: a persistent "test" banner, a distinct row state and an obvious Restore; recovery: one-action restore.
- **The seal is read as a score** - prevention: keep publication and ranking in separate sentences and link the run report; recovery: the report's score section.
- **Thirteen identical Evidence buttons are unusable by voice or screen reader** - prevention: unique accessible names; recovery: none needed once named.

## Emotional experience and pacing

- **Before:** healthy skepticism - the green light is a claim until the gates are walked. But the current first impression is helplessness, because the panel is already `not publishable` before the player does anything and offers no action.
- **During:** diligence - opening gates, following evidence, watching the labelled probe remove one support and the aggregate tighten.
- **After:** confidence if the gates hold; concern with a named next step if they do not. Never vague unease.
- **Peak and ending:** the deliberately failed publication attempt is the peak because it proves the gate gates; the ending is either the static seal with the run reference or a filed finding with its id. Today there is no peak and no ending - the panel is a wall of unknown.
- **Feeling to remove:** the suspicion that "not publishable" is paint rather than a gate. Only an attempt the player can make and read can remove it.

## Juice and feedback moments

- **Gate row settles** (level 1): the row ticks once and shows its verifier name and result; reduced motion: a static tick; sound: none. Decision surface, so level 1 is the ceiling.
- **Publication denied** (level 2): a calm amber receipt with the aggregate reason and the missing ids, focus moved to it, no shake; reduced motion: the same static card; sound: one low note, opt-in.
- **Release seal** (level 3, milestone only): a static stamp with the run reference and date, never confetti; reduced motion: the same stamp; sound: quiet completion, opt-in.
- **Probe active** (level 1): a persistent outlined banner and a `test` chip on the affected row - deliberately not a celebration, so it cannot be mistaken for a real verdict.

## Open questions

- Should a student ever see the validity gate set, or only an operator holding the release tools? The answer changes whether gate ids belong in the Guided Farm at all.
- How much evidence is too much for a human to read - what is the right summary layer above 13 rows plus the absence list?
- Should a self-attested gate be allowed to publish at all, and if so, with what visible caveat?
- Should the probe ever run against a real run's evidence, or only a practice copy? The answer decides whether a server endpoint may simulate a failure at all.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - **unmet:** the only release action is the CLI (`cli.ts:275-313`) and the ladder leads with ids (`release-panel.tsx:50-52`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - **unmet:** no action exists to preview; the CLI dry run has no confirmation (`cli.ts:275-313`).
- [ ] The result is visible in the journal/inbox and inspectable - **unmet:** no release or publication event is written to a journal or inbox; the Report tab is the only surface (`RunDetail.tsx:673-713`).
- [ ] Every gate row expands to its evidence and verifier - **partial:** rows open the drawer (`release-panel.tsx:294-325`), but the verifier is a static name with no result (`validity-summary.ts:97-111`).
- [ ] A missing independent verifier visibly blocks publication - **unmet:** `missing-verifier` is never produced for V gates (`validity-summary.ts:547-572`) and there is no publication attempt (`runs.ts:707-734`).
- [ ] A hand-supplied artifact is labelled as such - **unmet:** the drawer's provenance is derived from the row id, not the artifact (`release-panel.tsx:305-313`), and no per-artifact source list exists.
- [x] The aggregate report matches its gate rows - **met at the panel:** `publishable` is recomputed from the rows and `missingGateIds` is exactly the non-pass ids (`validity-summary.ts:584-607`). Caveat: the completeness verdict ignores failing rows (`:512`) - see the separate gap.
- [ ] Gate rows lead with a plain-language check name; gate ids appear only in the expanded detail - **unmet:** the row header is `row.id` (`release-panel.tsx:50-52`).
- [ ] A self-attested or hand-supplied artifact is labelled on its face and never counted as independent evidence - **unmet:** only the run-artifact ranking row can be `self-attested` (`validity-summary.ts:181-191`); no V gate is labelled on its face and no independence verdict exists.
- [ ] The publish attempt ends in an in-place receipt: the seal with the run reference, or the denial with the missing gate ids - **unmet:** there is no attempt; the pre-attempt warning is the only banner (`release-panel.tsx:161-175`) and no seal exists (`cli.ts:299-301`).
- [ ] At 360 px the gate table has no horizontal overflow, and axe is clean with a gate expanded and the denial shown - **unmet:** the table is inside `overflow-auto` (`release-panel.tsx:180`); axe is unverified static (no browser run).
- [ ] A test names the behaviour: null one verifier and assert publication is withheld with that gate named - **unmet:** tests cover a failing gate (`tests/validity-summary.test.ts:191-203`) but never a nulled verifier.

## Core dependencies (out of scope)

- The V1-V13 gate definitions, verifier contracts and fail-closed rules are engine and validity authority (`gates.ts:40-46`, `:325-336`, `:605-618`, `publish-gate.ts:63-114`). The dashboard must not reimplement or second-guess them.
- Release tooling decides publication; the UI displays the verdict and its evidence. Today `farmbench publish` is a dry run that emits nothing (`cli.ts:275-313`) and `dist/release.json` is written by the release workflow (`scripts/release.ts:452-527`).
- Persisting or serving the release report, the verifier results and a publication record per run is release-tooling and server work; the dashboard must not reconstruct them from prose.
- Evidence assembly, verifier execution and the strict profile stay in the validity CLI; the dashboard may only show what they produced.
