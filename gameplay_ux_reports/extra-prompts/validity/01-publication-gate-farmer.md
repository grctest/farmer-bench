# Publication gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/01-publication-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Run detail Release tab renders the V1-V13 ladder with state chips, verifier names, a per-gate evidence drawer and a missing-gate banner, and it is careful never to claim more than the rows prove (`release-panel.tsx:18-210`, `validity-summary.ts:545-611`); but the route calls `buildValidityRelease(summary)` with no release report, so every V row is `not-evaluated` even when a report exists on disk (`runs.ts:683-708`), and there is no publish attempt, labelled verifier probe, restore or in-place denial receipt in the dashboard - publication is a dry-run CLI (`cli.ts:274-302`, `publish-gate.ts:76-120`).

## What the prompt asks for

- **Know the gate set:** see which checks exist, which are independent, and which are self-attested.
- **Assemble evidence from a real season:** the artifacts the gates consume come from playing a fixed seed, not a hand-written report.
- **Watch a verifier be wired:** an independent verifier result is injected, not assumed.
- **Deliberately remove one:** null a verifier result and see whether publication is actually withheld.
- **Read the release report:** the aggregate says exactly why publication is denied when it is.
- **Publish or don't:** the attempt genuinely fails closed through the player-visible path.
- Surfaces: the Runs page release panel, the Compare view, the Integrity desk and the run report's gate section; Manual gets brief release and validity forms; the AI cockpit's run detail shows gate ids and verifier states.
- Controls: the gate picker lists plain check names with their state, never bare ids; Publish is one primary button labelled with what it will do; the probe is visually separate.
- Defaults: the probe defaults to the gate with the weakest verifier and is always marked "test"; the evidence viewer labels each artifact's source.
- Feedback: the gate table states what is missing before a publish attempt; afterwards either a published seal with the run reference or the denial with missing gate ids.
- Never hide an absent verifier, a cosmetic gate, or an aggregate that does not match its rows.
- Failure states: a blocked publication opens the gate list; a hand-supplied artifact is marked and re-runnable; an aggregate that says pass while V4 has no verifier is a finding, not a retry.
- Accessibility: keyboard through the table and drawers; state as icon plus text; tabular copyable ids; static seal under reduced motion; 360 px as one card per gate; the denial banner is a live region that takes focus.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate set with independence and self-attestation | partial | no | no | States include `missing-verifier` and `self-attested` (`release-panel.tsx:18-25`); verifier classes are static labels (`validity-summary.ts:95-109`); rows exist only in Run detail Report tab (`RunDetail.tsx:585-625`) |
| Evidence assembled from a finished season | partial | no | no | Run artifacts (manifest, archive, ranking, outcome, provenance) are read from the run record (`validity-summary.ts:111-271`); the V1-V13 release report is not stored with the run (`validity-summary.ts:71-72`) |
| Watch a verifier be wired | no | no | no | A verifier name is shown; no verifier result can be injected or viewed |
| Deliberately remove one verifier result | no | no | no | No probe control exists; the CLI has no probe either |
| Aggregate report that explains denial | partial | no | no | Publishable badge, reason and missing ids (`release-panel.tsx:152-174`); because no release is passed, reason is always "No release report is stored with this run" (`validity-summary.ts:590-598`) |
| Publish attempt through the visible path | no | no | no | The dashboard has no publish action; `farmbench publish` is a dry run that emits no artifact (`cli.ts:274-302`) |
| Release panel on the Runs page | yes | yes | partial | Report tab under Run detail (`RunDetail.tsx:69-130`, `:585-625`); the AI cockpit has no run detail release view |
| Release evidence in Compare | no | no | no | Compare shows NAV/cash, ruleset, catalog and autonomy only (`CompareScreen.tsx:105-256`) |
| Release card in the Integrity desk | no | no | no | The desk renders probe, advisory, divergence, conservation and findings cards only (`integrity-desk.tsx:1227` onward) |
| Gate row expands to evidence and verifier | partial | partial | no | Each row opens an Evidence drawer with gate, state, verifier, artifact, detail, evidence and not-published sections (`release-panel.tsx:79-135`, `:293-324`); no verifier result beyond the state |
| Plain check name leads; id only in detail | no | no | no | The first column is the gate id (`release-panel.tsx:48-51`); the label follows in the next cell |
| One-line consequence per gate | no | no | no | No consequence field exists on `ValidityGateRowView` (`protocol.ts:275-292`) |
| Artifact provenance (run versus hand) | partial | partial | no | Provenance is derived in the drawer header from the row id (`release-panel.tsx:304-312`); the not-published list names absent evidence with reasons (`release-evidence.ts:19-129`) |
| Denial banner and in-place receipt | partial | no | no | A warning banner lists missing gate ids before any attempt (`release-panel.tsx:160-174`); there is no attempt and therefore no receipt |
| Empty state for no run selected | no | no | no | The panel is only reachable inside one run, so the prompt's empty state has no home |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **Every V gate is structurally unevaluated.** The release route never reads a stored release report and calls `buildValidityRelease(summary)` without one (`runs.ts:695-703`), so `buildReleaseGates(undefined)` returns thirteen `not-evaluated` rows (`validity-summary.ts:545-570`) and the reason is fixed (`:590-598`). The panel is honest but cannot show a pass even when the evidence file exists.
- **Completeness is always empty.** `buildEvidenceCompleteness(release)` with no release lists every mandatory id as missing and `complete` false (`validity-summary.ts:466-519`), while the UI correctly says sections count only when the report carries them (`evidence-card.tsx:620-721`).
- **No publish or probe verb.** There is no button to attempt publication, null a verifier, or restore it; the only publication path is the CLI dry run (`cli.ts:274-302`, `scripts/release.ts:159-165`).
- **The gate row leads with an id.** The prompt wants a plain check name first and the id in the expanded detail; the table's `th` is `row.id` (`release-panel.tsx:48-51`).
- **Verifier is a name, not a result.** `verifierClass` is filled from a static map (`validity-summary.ts:95-109`) and the drawer repeats it (`release-panel.tsx:97-99`); nothing shows what the verifier returned.
- **No consequence line.** `ValidityGateRowView` has id, label, state, detail, verifierClass, evidence and artifactRef (`protocol.ts:275-292`); a player must infer what a failing gate withholds.
- **No evidence assembly.** The run artifacts are listed, but no action collects a seed-1 run's artifacts into a release evidence bundle or shows produced versus supplied per section.
- **The not-published list carries the weight.** Seventeen entries explain why gates cannot be shown (`release-evidence.ts:19-129`, `release-panel.tsx:248-267`); it is honest but reads as a wall of absence with no next step attached to each row.
- **No surface in Compare or the Integrity desk.** Both are named by the prompt; neither has a release or gate card (`CompareScreen.tsx:105-256`, `integrity-desk.tsx:1227` onward).
- **No seal or publication state.** `publishable` is a badge, not a seal with a run reference, and nothing distinguishes "approved" from "published".

## Proposed UX

- **Gate ladder, restructured:** each row leads with the plain check name and a short state icon plus word; the id sits in a monospace chip after the name and repeats in the drawer title. Columns: Check, State, Verifier (name and, when published, its result), Consequence, Details.
- **One-line consequence:** static copy per gate - "withholds the score from the leaderboard", "blocks the archive from being trusted", "does not affect ranking" - so a red row means something without opening it.
- **Release summary bar:** "13 gates · 0 evaluated · 13 not evaluated" beside the publishable badge and the reason; when a release report is attached, the counts become "9 pass · 1 fail · 3 not evaluated" and the missing ids are listed in full.
- **Evidence assembly card:** "Assemble evidence from this run" lists each expected artifact with a provenance chip - produced by the run, supplied by hand, absent - and a link to the artifact row; it never marks a hand-supplied file as run evidence.
- **Labelled probe (practice runs only):** a separate control from Publish - "Test: remove one verifier result" - with a gate picker defaulting to the weakest verifier. A persistent banner stays until restored: "Test probe active: V4 verifier result removed. Publication will be denied." Restore is one action.
- **Attempt publication:** a primary button that always returns an in-place verdict - either the seal with the run reference, or a denial card naming the missing gate ids, the aggregate reason and the next step per row. If the release tooling cannot be reached from the dashboard, the card says so and links the CLI step instead of pretending.
- **Denial receipt:** kept in the panel until dismissed, with a "Retry after fixing" action and a Copy of the gate ids.
- **Fairness hand-off:** the V1 row links to the Fairness card (see the fairness-knob report) instead of only saying the evidence is not published.
- **Compare strip:** a compact release row per side - publishable state and missing gate ids - with no combined rank, above the existing NAV chart.
- **Integrity desk card:** the probe and its banner live here, next to the existing adversarial probe families (`integrity-desk.tsx:852-946`), because the probe is an operator test, not a publication.
- **Primary flow:** open Report -> read the ladder -> expand one gate -> assemble evidence -> run the labelled probe -> attempt publication -> read the denial -> restore -> retry -> read the seal or file the finding.

## Data and server needs

- The release route must read the stored release report and pass it to `buildValidityRelease(summary, release)` (`runs.ts:695-703`, `validity-summary.ts:577-611`); today it never does.
- `ValidityGateRowView` needs a `consequence` string and a `verifierResult` (pass, fail, unavailable, not run) beside `verifierClass` (`protocol.ts:275-292`).
- A probe endpoint scoped to practice sessions that returns a clearly labelled simulated state; no production route may force a failure, and the probe must never touch the real evidence file.
- A publication-attempt endpoint backed by `evaluatePublicationGate` (`publish-gate.ts:76-120`), or an explicit decision to keep it CLI-only and show the exact command.
- Per-artifact provenance for the evidence assembly card: run-produced, hand-supplied or absent, with the artifact ref already present on the row (`protocol.ts:290-291`).
- Compare needs a release row per side; the compare route already has both run refs (`runs.ts:881-899`).
- The seal needs a run reference and a publication record; the current CLI emits none (`cli.ts:290-300`), so the UI must show "approved, not published" until one exists.

## Accessibility

- The gate table is a real table with a caption; each row's Evidence button is a button, and the drawer traps focus, closes on Escape and returns focus to the row.
- State is an icon plus text (`pass`, `fail`, `missing verifier`, `self-attested`, `not evaluated`), never colour alone; the probe and Publish have distinct accessible names.
- Gate ids, hashes and counts use tabular figures and have Copy actions; long hashes wrap visually and copy whole.
- The denial banner is a live region and focus moves to it after an attempt; the seal is static under reduced motion.
- At 360 px the table becomes one card per gate - name, state, consequence - with the id in a disclosure and no horizontal scroll.
- Axe: with a gate expanded and the denial shown, no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** the student knows a benchmark produces a score, evidence and a release, and that some checks are independent.
- **Likely misconception:** "A green summary means everything passed." The gate table expands to prove each row, and the summary counts never exceed the rows.
- **First success:** expanding one gate and following its evidence to the artifact.
- **Teaching order:** what a gate is -> evidence -> verifier -> aggregate -> denial.
- **Safe practice:** the probe is a labelled test action on a practice run; nothing real is published.

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every aggregate expands to its rows; recovery: the denial lists the missing ids.
- **A hand-supplied artifact passes as run evidence** - prevention: provenance labels on every artifact; recovery: re-run the season.
- **A cosmetic gate is mistaken for a real one** - prevention: self-attested gates marked distinctly and never counted as independent; recovery: file a finding.
- **The seal is read as a score** - prevention: separate publication from ranking in the copy; recovery: link to the run report.
- **A disabled Publish with no reason** - prevention: the button stays enabled and the attempt returns the denial, or the reason is written under it; recovery: the denial links each missing gate.
- **The probe is left active and read as a real failure** - prevention: a persistent labelled banner and a distinct probe state on affected rows; recovery: Restore in one action.

## Emotional experience and pacing

- **Before:** healthy skepticism - the green light is a claim until you walk the gates.
- **During:** diligence - opening gates, following evidence, watching the probe remove one support.
- **After:** confidence if the gates hold; concern with a clear next step if they do not.
- **Peak and ending:** the failed publication attempt is the peak because it proves the gate gates; the ending is a clean release or a filed finding.

## Juice and feedback moments

- **Gate row settles** (level 1): the row ticks once with its verifier name; reduced motion: static tick; sound: none.
- **Publication denied** (level 2): a calm amber card with the missing ids, no shake; reduced motion: static card; sound: one low note, opt-in.
- **Release seal** (level 3, milestone): a static seal with the run reference and the date; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should a student ever see the validity gate set, or only an operator with the release tools?
- How much evidence is too much for a human to read - what is the right summary layer above the rows?
- Should a self-attested gate be allowed to publish at all, and if so, with what visible caveat?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every gate row expands to its evidence and verifier.
- [ ] A missing independent verifier visibly blocks publication.
- [ ] A hand-supplied artifact is labelled as such.
- [ ] The aggregate report matches its gate rows, and each row's count is never larger than the rows.
- [ ] Gate rows lead with a plain-language check name; gate ids appear only in the expanded detail.
- [ ] A self-attested or hand-supplied artifact is labelled on its face and never counted as independent evidence.
- [ ] The publish attempt ends in an in-place receipt: the seal with the run reference, or the denial with the missing gate ids.
- [ ] The labelled probe is restorable in one action and its banner persists until restored.
- [ ] At 360 px the gate table has no horizontal overflow, and axe is clean with a gate expanded and the denial shown.
- [ ] A test names the behaviour: null one verifier and assert publication is withheld with that gate named.

## Core dependencies (out of scope)

- The V1-V13 gate definitions and verifier contracts are engine and validity authority (`gates.ts:21-64`, `publish-gate.ts:76-120`).
- Release tooling decides publication; the UI displays the verdict and its evidence, and today the CLI publication is a dry run that emits nothing (`cli.ts:274-302`).
- The release report is produced by `validity:gates --collect` and is not stored with a run (`scripts/validity-gates.ts:1-100`, `validity-summary.ts:71-72`); persisting or serving it is a release-tooling change.
- Evidence assembly, verifier execution and the strict release profile stay in the validity CLI; the dashboard must not reimplement them.
