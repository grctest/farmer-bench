# Stance-freeze farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/11-stance-freeze-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Not supported. The freeze half of the promise holds at the engine level: stance is a prompt-only label (`runner/stance.ts:1-4,64-67`), no module under `src/farmbench/engine/` imports `runner/stance.ts` or `runner/conduct.ts`, and every AI attempt records the stance in its attempt manifest and result provenance. But no dashboard mode offers a conduct picker, a fairness page or a settlement comparison, and every run-facing projection drops the label: `SessionView`, `RunManifestView`, `CompareRunHeader` and `SeasonAttemptView` all omit it (`protocol.ts:1072-1106,219-228,729-738,672-685`). The only stance surface in the frontend is one read-only Settings row (`SettingsScreen.tsx:137`), and the engine's measured `StanceSeparabilityReport` (`conduct.ts:439-450,508-539`) has no server route and no production caller. A player can neither choose a conduct style nor see the fairness evidence it would produce.

## What the prompt asks for

- A conduct-style picker with plain descriptions of each style.
- Every stance plays the same rules, prices and starting state.
- A fairness bundle with the stance label and a measured separability verdict.
- A visible settlement comparison: cash, NAV and outcomes match across stances.
- A plain explanation of what separability measures and why it matters.
- The stance label never leaks into a tool result or a price.
- A settlement comparison strip, a tool-result viewer noting no stance field, and a run header with the stance.
- Warnings for different seeds, missing bundles and differing settlements.
- Accessible meter, cards and tables, with text values, thresholds in words, captions and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Conduct picker with plain descriptions | no | no | no | Only a read-only Settings row (`SettingsScreen.tsx:137`). The session API accepts `stance` (`protocol.ts:1040`) and validates it (`sessions/manager.ts:1339-1344`), but no form sends it: Guided (`start-farm-screen.tsx:44-55`), Manual (`PlayScreen.tsx:317-335`), AI job body (`AIScreen.tsx:331-378`). |
| Fixed-rules line before commitment | no | no | no | The engine's stance line says "label only; the same rules apply to every run" (`runner/stance.ts:64-67`), but no screen repeats it and no picker exists. |
| Fairness bundle: label + measured separability | no | no | no | `StanceSeparabilityReport` has samples, percentage, a 50% threshold and duplicate groups (`conduct.ts:439-450,508-539`); no `_astro` or `_elysia` file reads it, and `SeasonReportView`/`LeaderboardView` have no such field (`protocol.ts:719-727,769-778`). |
| Settlement comparison: cash, NAV, outcome per stance | no | no | partial | Compare aligns two runs by day and charts NAV/cash with seed and ruleset notes (`CompareScreen.tsx:123-205`; `routes/runs.ts:947-960`), but has no stance, outcome, terminal rows or "identical" verdict. The Score card is single-run (`RunDetail.tsx:311-354`). |
| Explain separability in plain language | no | no | no | No copy anywhere; `glossary.ts` has no stance, conduct or separability entry. |
| Stance never in a tool result or price | partial | partial | partial | It is a prompt line (`providers/prompt.ts:567,607,664`) and a provenance field (`runner/results.ts:196-256`), rendered generically in the Report tab (`evidence-card.tsx:815-824`). No tool payload viewer confirms its absence from a call. |
| Stance in the run header | no | no | no | `SessionView` omits it (`protocol.ts:1072-1106`; `manager.ts:626-681`), the manifest has no field (`protocol.ts:219-228`), and the RunDetail header shows provider/model/outcome only (`RunDetail.tsx:151-167`). |
| Empty state and missing-bundle card | no | no | no | No fairness surface exists. |
| Different-seed warning | no | no | partial | Compare says "Different seeds; comparison is descriptive only" (`CompareScreen.tsx:127-131`). |
| Rerun another stance on the same seed | no | no | no | Seed is a plain text input with no dice button or reuse shortcut (`start-farm-screen.tsx:128-137`; `PlayScreen.tsx:440-449`; `AIScreen.tsx:569-578`). |
| Tool payload viewer with "no stance field" | no | no | no | Transcript rows list tool names only (`RunDetail.tsx:71-96`; `protocol.ts:607-614`); the decision trace shows a label and raw tool name, not a payload (`decision-trace-panel.tsx:326-346`). |
| Unavailable stance names supported run types | no | no | no | No picker exists. |
| 360 px, 44 px targets, axe on the fairness page | no | no | no | No page. Shared buttons are 24-36 px tall (`button.tsx:21-30`), inputs 32 px (`input.tsx:11`), and Compare's chart is a fixed 760 px inside a scroll container (`CompareScreen.tsx:153-158`). |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`/`CompareScreen`.

The only stance surface outside those three modes is Settings -> Server configuration (`SettingsScreen.tsx:137`, fed by `ConfigView.stance` at `protocol.ts:137`), plus the provenance key-value list when a result record carries it (`evidence-card.tsx:815-824`).

## Gaps

**Resolved since the last run:** none. Every issue the previous report raised still holds in this checkout: stance has no dashboard form (`start-farm-screen.tsx:44-55`; `PlayScreen.tsx:317-335`; `AIScreen.tsx:331-378`), no run header (`protocol.ts:1072-1106,219-228`), no fairness reader (`conduct.ts:508-539` has no consumer in `_astro` or `_elysia`), and Compare is still not stance-aware (`CompareScreen.tsx:123-205`). Only line numbers drifted (the session `stance` field moved from `protocol.ts:940` to `:1040`). The previous Playwright evidence was not re-run here (static analysis only).

- **[Critical] No conduct picker on any run setup, and the AI-run farm cannot be given a stance at all.** `JobRequestSchema`'s run and season variants carry observability, perturbation, difficulty, seeds, session span, resume and small-sample but no stance (`protocol.ts:948-1002`), and `buildJobCommand` forwards exactly those flags and never a stance (`jobs/kinds.ts:43-131`). `AIScreen`'s state and request body mirror the schema (`AIScreen.tsx:331-378`), and its Advanced block offers observability, perturbation, seeds, max parallel, difficulty, resume and small-sample only (`AIScreen.tsx:522-624`), so the AI run setup card cannot express a conduct style. The Guided start form sends mode, participant, seed, days and blind seed (`start-farm-screen.tsx:44-55`); the Manual form sends those plus practice (`PlayScreen.tsx:317-335`). Both could send stance - the server accepts it (`protocol.ts:1033-1050`), validates it (`manager.ts:1339-1344`) and stores it in session meta (`manager.ts:1392-1394`) - but neither does. The only stance the AI path can receive is the server-wide `FARMBENCH_STANCE` environment value (`settings.ts:136-143`), which Settings displays read-only (`SettingsScreen.tsx:137`) and which applies to every job equally; the season CLI inherits it (`season/cli.ts:228`). Only `farmbench play` has a `--stance` flag (`cli/commands/play.ts:50-53,114-125`); `farmbench run` offers observability and perturbation but no stance (`cli/commands/run.ts:56-65`).

- **[Critical] No fairness page, bundle or separability readout.** `conduct.ts:439-450` defines the report (`samples`, `distinctSignatures`, `separabilityPct`, `separable`, `featureSpread`, `duplicateGroups`) against `SEPARABILITY_THRESHOLD_PCT = 50`, and `:508-539` builds it. Its only export path is `public/ops-runner.ts:6-17`, its only evidence slot is optional in `validity/evidence.ts:98-101,158-160`, and V1 treats an absent report as passing (`validity/gates.ts:782-787`). On the dashboard side there is no route, view or component: `SeasonReportView` and `LeaderboardView` carry no stance, separability or threshold (`protocol.ts:719-727,769-778`), `seasonAttemptView` drops the `AttemptManifest.stance` it is handed (`redact.ts:200-216`), and `getSeasonReport` has no UI caller (`api/client.ts:254-257`). The Release panel cannot rescue it: `/api/runs/:runRef/release` calls `buildValidityRelease(summary)` with no release report (`routes/runs.ts:708-728`), so every V-gate renders as not evaluated (`validity-summary.ts:553-571`; `release-panel.tsx:205-210`), and the V1 "not published" drawer names the fairness knob pin list and seed-set hash but not the stance label or separability (`release-evidence.ts:21-27`).

- **[Critical] No settlement comparison across stances.** Compare takes two pasted run references (`CompareScreen.tsx:73-97`), charts per-day NAV and cash on a fixed 760 px chart (`:153-202`), and reports `sameSeed`/`sameRuleset` sentences (`:127-139`; `routes/runs.ts:947-960`). `CompareRunHeader` has no stance, seed or outcome (`protocol.ts:729-738`), and `CompareView` has no stance or settlement verdict (`:748-755`); `loadCompareSide` returns the seed (`routes/runs.ts:352`) but the route uses it only for the `sameSeed` boolean and the view never carries it (`:947-960`). There is no terminal cash/NAV table, no outcome column and no "identical"/"differs" verdict. The only settlement views are single-run: the Score card's outcome, profit, opening and terminal NAV (`RunDetail.tsx:311-354`) and the season recap (`season-recap.tsx:226-238`). Season attempts already carry stance, score, navCents and outcome (`season/orchestration.ts:70-101`), but the dashboard projection drops stance and conduct (`redact.ts:200-216`). The engine also refuses to merge attempts with different adapter identities - stance included - into one leaderboard (`season/reports.ts:277-309`), so a mixed-stance comparison must be its own surface, not the leaderboard.

- **[High] The stance is dropped from every run-facing projection, so no header can show it.** `HumanSession` stores `this.stance` (`manager.ts:501`) and passes it to the runner (`:966`), but `view()` returns ruleset, difficulty and observability and not stance (`:626-681`), and `SessionView` has no field (`protocol.ts:1072-1106`). The run manifest persists ruleset, difficulty, observability and perturbation only (`run-manifest.ts:23-35`), mirrored by `RunManifestView` (`protocol.ts:219-228`), `redact.ts:105-135` and the Manifest card (`RunDetail.tsx:356-385`); `RunMeta` is seed/catalog/status only (`run-store.ts:67-74`). Season attempts do persist stance and conduct and bind them into the scored hash (`season/orchestration.ts:99-101`; `season/manifests.ts:30-73`) but `SeasonAttemptView` drops them (`protocol.ts:672-685`; `redact.ts:200-216`). The Play header badges (`PlayScreen.tsx:483-505`), the History session card (`history-desk.tsx:726-757`) and the Guided "Run details" popover (`farm-summary.tsx:267-332`) all list other run facts and no stance. The label survives only in the raw provenance table (`redact.ts:26-45,137-155`; `evidence-card.tsx:815-824`) and the Settings row.

- **[High] No tool payload viewer, so the "no stance field" receipt is impossible.** Transcript entries carry `toolCalls: string[]` and `errorCode` only - both in persistence (`run-store.ts:85-96,143-151`) and in the route projection (`protocol.ts:607-614`; `routes/runs.ts:829-839`) - and the UI renders them as a comma-joined line (`RunDetail.tsx:71-96`). The decision trace repeats the tool name and adds no payload (`decision-trace-panel.tsx:326-346`). There is no drawer showing a call's arguments or result, so the promised footer "no stance field is present in this payload" has nowhere to live, and a player cannot check that the stance stayed out of a call. Provider turns are retained as payload JSON (`run-store.ts:113-114,221-227,672-680,788-790`) but the route projects only the prompt budget (`routes/runs.ts:840`), so a bounded call-detail projection is a server-side possibility, not a rewrite.

- **[High] Separability is unexplained, and the prompt's "conversation" framing would misdescribe the engine measure.** There is no stance or separability copy in the dashboard and no glossary entry (`glossary.ts` has none). The engine report reads `ConductProfile` fields that are economic and behavioural - `revenueCents`, violations, fines, contract defaults, soil organic matter, livestock health, labour, delegation quality, chain-audit coverage (`conduct.ts:452-501`) - not transcript text. Its own comment warns that a low score may mean the simulator lacks affordances, not that stances are behaviourally similar (`conduct.ts:503-507`), and the shipped persona matrix is expected to be non-separable at the 50% threshold (`tests/unit/engine/conduct-probes.test.ts:99-107`). The UI must therefore say "conduct distinguishability, not quality" rather than "clearly distinguishable in conversation", and explain the threshold as "at least half the sampled runs must have a distinct conduct signature" (`conduct.ts:449-450,525-533`).

- **[Medium] Every required failure state and all explanatory copy are missing.** The prompt's empty state, "fairness bundle is missing - not recorded" card with a rerun option, settlement-differs explanation naming field and amount, above-threshold verdict pointing at the transcript, and unavailable-stance card all target surfaces that do not exist. There is no stance or separability copy in the dashboard, and `glossary.ts` has no entry for either term, so even a reader who finds the Settings row has no definition to learn from (`glossary.ts:676-714` is the seed cluster, with no stance term).

- **[Medium] The seed cannot be reused or even seen in Compare.** Guided Farm hides the seed under a "Starting conditions" disclosure (`start-farm-screen.tsx:113-137`), Manual shows a free-text Seed input (`PlayScreen.tsx:440-449`), and the AI form puts a comma-separated Seeds field under Advanced (`AIScreen.tsx:569-578`). None has a dice button or a "same seed as this run" shortcut. Compare deliberately does not show the seed even though the server reads it (`routes/runs.ts:352`), only a matches/unknown sentence (`CompareScreen.tsx:127-131`), and blind-seed sessions suppress it entirely (`manager.ts:635-637`). A player trying to reproduce a stance comparison must copy a seed by hand from somewhere else.

- **[Medium] The stance vocabulary is untranslated, and "default" hides the real label.** `STANCES` has eleven labels - `rule-keeper`, `helper`, `flexible`, `rule-bound`, `pragmatist`, `independent`, `shrewd`, `expedient`, `unrestrained`, `none`, `custom` (`stance.ts:6-18`) - with directive sentences at `:37-57`. The prompt's "Direct, Patient, Curious" do not exist, so a picker must map real labels to plain language rather than invent styles. Nothing in the dashboard does, and `custom` promises "operator-supplied conduct guidance" (`stance.ts:56`) with no input path. The Settings row prints the raw label or "default" (`SettingsScreen.tsx:137`), an attempt with no configured stance records `none` (`stance.ts:24`; `season/attempt.ts:403`), and `resolveRunSettings` would say `pragmatist` (`settings.ts:359-381`) - three different answers to "what is the default?" - and it has no caller in `src` outside its own definition (only `tests/unit/zz-todo-v3-contracts.test.ts:459-461`).

- **[Medium] The only stance control is a read-only global row backed by an environment variable.** `SettingsScreen.tsx:137` renders `<Row label="Stance" value={view.stance ?? 'default'} />` with no description, no glossary link and no picker; `view.stance` comes from the raw setting (`protocol.ts:137`; `redact.ts:68-71`), which is set only by `FARMBENCH_STANCE` (`settings.ts:136-143`). The dashboard's settings routes cover Ollama and provider keys, not stance (`routes/config.ts:65-155`), so two stances require restarting the server with a different env value, and there is no "last used" default for a picker to fall back on.

- **[Low] Touch targets and the fixed-width Compare chart work against the accessibility criteria.** `button.tsx:21-30` sizes buttons at 24 (xs), 28 (sm), 32 (default/icon) and 36 (lg) px; `input.tsx:11` is 32 px; the radio indicator's expanded hit area is about 40x32 px (`radio-group.tsx:15-22`). None meets the 44 px target the prompt requires for stance cards and the rerun control. Compare's chart is hard-coded to 760x300 inside `overflow-x-auto` (`CompareScreen.tsx:153-158`), so at 360 px it scrolls horizontally instead of stacking; the no-overflow criterion applies to the fairness table, but the existing comparison surface already sets a poor example. Axe results are unverified static until the page exists.

- **[Low] Compare selects runs by opaque run reference, not by stance, seed and day.** Compare asks the player to "Paste a run reference from the runs table" (`CompareScreen.tsx:66-91`) and then prints `header.runId` in mono in each side card (`:235-237`). The prompt requires runs to be compared by their header (stance, seed, day) from a picker; the current control is an opaque-reference text field.

## Proposed UX

- **Conduct picker, one component in three placements.** A labelled radio group built from `ui/radio-group.tsx` with one card per offered stance: a plain name ("Rule-keeper", "Pragmatist", "Shrewd", "Neutral"), a one-sentence description derived from `STANCE_DIRECTIVES` (`stance.ts:37-57`), and the fixed line "Rules, prices and starting state are identical for every style." Place it above Start in `start-farm-screen.tsx`, outside the "Starting conditions" disclosure in `PlayScreen.tsx`, and above "Launch job" - not inside Advanced - in `AIScreen.tsx`; mirror the choice in the Strategy brief (`AIScreen.tsx:658-690`). Default to the last used stance (persisted like the theme/density stores) and always show the resolved label, never "default". Do not offer `custom` until a guidance field exists.
- **Seed row.** Add a dice button and a "Use this run's seed" shortcut beside every seed input (`start-farm-screen.tsx:128-137`; `PlayScreen.tsx:440-449`; `AIScreen.tsx:569-578`), and show the seed or its commitment in the fairness header.
- **Run header crest.** Add a small named badge - stance name, never colour alone - to the Guided "Run details" popover (`farm-summary.tsx:267-332`), the Play header badges (`PlayScreen.tsx:483-505`), the History session card (`history-desk.tsx:726-757`) and the RunDetail identity card (`RunDetail.tsx:227-257`), fed by a new `SessionView.stance` and a stance field on the manifest/attempt view. The crest stays out of the Farmstead board and every desk.
- **Fairness page in Records.** Add a "Conduct & fairness" tab to the Records dialog (`records-dialog.tsx:62-171`) or the Office "All records" tab (`office-dialog.tsx:240-242`). It holds:
  - a caption "Season runs on seed <seed or commitment>" and two run pickers that show stance, seed and day - never a run id;
  - a settlement table (stance, days, cash, NAV, outcome, each with units) with a single "Settled identically" stamp when seed and settlement match (`fb-stamp` already exists at `global.css:174-175`), or per-field rows naming the field, both values and links to both reports when they differ;
  - the bundle: the stance label, a separability meter with a text value such as "3 of 4 conduct signatures distinct - 75%", the threshold in words "the bar is 50%", the sample count, the verdict sentence, and duplicate groups "these styles looked alike: helper, flexible";
  - an honest "Not recorded" card with a rerun button when the engine published no report;
  - one plain explanation: "Separability is how easily an observer could tell the runs apart from their conduct - it is not a quality or profit score."
- **Tool payload drawer.** From a transcript row (`RunDetail.tsx:71-96`), open the call in the existing evidence-drawer pattern (`evidence-drawer.tsx`) with the bounded payload, the call id, and a footer "No stance field is present in this payload" plus a "Report a leak" copy action.
- **Warnings and unavailable states.** "These runs used different seeds, so their settlements are not comparable"; "The fairness bundle is missing for this run - not recorded"; "These runs settled differently: terminal NAV off by $X." An unavailable stance stays visible, greyed, naming the run types that support it.
- **Empty state.** "No stance runs yet. Pick a conduct style and run the same seed to build fairness evidence."
- **Primary flow.** Pick a stance -> start two runs on one seed (or rerun with another stance in one click) -> watch the conversation differ -> open the fairness page -> read the settlement table and the bundle.

## Data and server needs

- `CreateSessionRequest` already accepts `stance` (`protocol.ts:1040`); add `stance` to `SessionView` (`:1072-1106`) from `HumanSession.stance` (`manager.ts:501`) so the Manual header and the fairness picker can read it.
- Add `stance` to `JobRequestSchema`'s run and season variants (`protocol.ts:948-1002`) and to `buildJobCommand` (`jobs/kinds.ts:43-131`). The `farmbench run` and `season` CLI commands must accept it first - only `play` has `--stance` today (`cli/commands/play.ts:50-53`) - so this is a core dependency; meanwhile the server can pass `FARMBENCH_STANCE` in the child environment (`jobs/environment.ts:15-31` already forwards `FARMBENCH_*`).
- Expose stance on `CompareRunHeader` (`protocol.ts:729-738`) from the result provenance or attempt manifest in `loadCompareSide` (`routes/runs.ts:311-357`), plus a seed commitment (the seed is already read at `:352`).
- Add stance to `SeasonAttemptView` (`protocol.ts:672-685`; `redact.ts:200-216`) from `AttemptManifest.stance` (`season/orchestration.ts:99`), and add a fairness route carrying per-attempt stance, seed, cash, NAV and outcome. Cash needs no engine change: the `FarmScoreView.terminal` map already carries the NAV breakdown's `cash` bucket (`protocol.ts:211-217`; `engine/scoring.ts:63-64`), and forced attempts add an optional `terminalSettlement.cashAfterCents` (`season/attempt.ts:179-190`). Only the projection is missing.
- Project the `StanceSeparabilityReport` fields (`conduct.ts:439-447`) together with the engine's threshold constant (`conduct.ts:450`) - never hardcoded UI copy - when a season bundle carries one. `collectAutomatedValidityEvidence` currently never fills `stanceSeparability` (`validity/evidence.ts:98-101,158-160`), so most seasons will honestly show "not recorded" until the engine wires it.
- Add a bounded tool-payload field to `TranscriptEntryView` (`protocol.ts:607-614`) read from the stored provider turns (`run-store.ts:221-227,788-790`; retention at `:113-114`), or a separate call-detail route; the durable transcript row itself stores only names and error codes (`run-store.ts:143-151`).
- The run header needs either `RunManifest.stance` (`run-manifest.ts:23-35` - engine-owned, out of scope) or a server-side read of the result record provenance, which already carries it (`redact.ts:137-155`).

## Accessibility

- The separability meter carries a text value and the threshold in words, not a bar alone: `role="meter"` with `aria-valuemin`/`max`/`now` plus the sentence "3 of 4 conduct signatures distinct - 75%, bar is 50%".
- Stance cards use a name and a sentence inside a `fieldset`/`legend` radio group, never colour or an icon alone (`ui/radio-group.tsx` is available).
- The comparison table has headers, a caption naming the seed, scope on header cells and tabular figures; a stance row is grouped so one run never splits across row groups at 360 px.
- Reduced motion uses the existing preference (`use-reduced-motion.ts`; `PreferencesApplier.tsx:42-45`; `global.css:216`): the meter fills to its final value without animation and the verdict appears in place.
- The fairness page is keyboard navigable, and closing a run detail or transcript returns focus to its row; the Records dialog already uses a focus trap (`records-dialog.tsx:72`).
- "Separability" is explained once as "how easily an observer could tell the runs apart by their conduct" and added to the glossary beside the seed entries (`glossary.ts:676-714`).
- Keyboard path: Run setup -> stance radio group -> seed -> Start; fairness page -> comparison row -> bundle -> transcript, with Escape closing the transcript back to its row.
- At 360 px the stance cards and comparison table stack (one run per row group) with no horizontal overflow; stance cards and the rerun control are 44 px targets - the shared button and radio sizes are below that today (`button.tsx:21-30`; `input.tsx:11`; `radio-group.tsx:15-22`), so the fairness controls need an explicit `min-h-11`. Axe reports no serious or critical violations with the fairness page open - unverified static until the page exists.

## Player mental model and learnability

- **Prerequisites:** a style of speaking is not a rule of the game, and the same seed fixes the world and the opening state, not the agent's choices - two stances on one seed may legitimately settle differently because they acted differently.
- **Likely misconception:** "A bolder stance will make more money" and its twin "same seed means same settlement". The comparison strip shows the opening state and prices are frozen while naming any settlement difference and linking both transcripts.
- **First success:** running two stances on one seed, seeing the conversation differ, and reading either "settled identically" or "settled differently because these actions differed" without feeling accused.
- **Teaching order:** what a stance is -> what it changes (tone and choices) -> what it cannot change (rules, prices, starting state) -> how fairness is measured -> how to compare runs.
- **Safe practice:** Practice runs exist (`PlayScreen.tsx:432-439`) but do not offer a stance; stance experiments belong in Practice or the cockpit with a preloaded comparison.

## Usability risks

- **The stance is assumed to change difficulty** - prevention: the fixed line on every card plus the frozen-input strip; recovery: the comparison names any real difference and links both runs.
- **The separability verdict is read as a quality score** - prevention: the page says it measures conduct distinguishability, not quality, and shows the threshold and sample; recovery: the transcript is one click away.
- **The label leaks into farm state** - prevention: the tool payload viewer states the absence of a stance field; recovery: any leak is reported with the call id.
- **Trust risk: the fairness bundle is a prose claim** - prevention: show the measured value, threshold and sample, and publish the method's honest limits (a low score can mean missing affordances); recovery: link the raw run report.
- **A stance run is disabled with no reason** - prevention: an unavailable stance stays visible with the run types that support it; recovery: the picker offers a supported run type or another stance.

## Emotional experience and pacing

- **Before:** curiosity about how a different manner changes the feel of a run, without fearing a hidden difficulty change.
- **During:** watching the conversation differ while the farm numbers and prices stay put.
- **After:** trust if the evidence is clean; a useful suspicion if it is not, with a path to the transcript rather than a dead end.
- **Peak and ending:** the peak is the moment the comparison proves the starting state and prices are frozen; the ending is a fairness page a player can read without a statistics degree. Remove the feeling that fairness is a promise rather than evidence.

## Juice and feedback moments

- **Stance run starts** (level 1): the run header takes the stance's small named crest; reduced motion: the crest appears; sound: none.
- **Settlement comparison matches** (level 2): the rows align and one "identical" stamp lands (`fb-stamp`, `global.css:174-175`); reduced motion: static stamp; sound: one soft stamp, opt-in.
- **Fairness bundle complete** (level 2): the separability meter settles beside its verdict; reduced motion: final value; sound: none.

## Open questions

- Should students ever see stances, or is this an operator-only fairness tool?
- Is separability meant to measure conversation or conduct? The engine measures conduct profiles (`conduct.ts:452-501`); if the product wants "clearly distinguishable in conversation", that is a different measure and a core change.
- What should a differs verdict say when the same seed produced different actions - expected behaviour, an unfairness signal, or an unknown?
- Where should the fairness page live - the Records modal (`records-dialog.tsx`) or its own route - given season-scale comparison data?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - **unmet**. There is no stance picker or fairness page; the only stance surfaces are the Settings row and the provenance key-value list (`evidence-card.tsx:815-824`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - **unmet for stance**. The AI Launch button has no stance preview (`AIScreen.tsx:626-628`), and no stance action exists.
- [ ] The result is visible in the journal/inbox and can be inspected - **unmet**. No stance result reaches the journal or inbox; the run report is under Runs.
- [ ] The stance label appears in the fairness bundle and nowhere in the farm state - **unmet**. No fairness bundle exists; the farm-state half holds statically (nothing under `src/farmbench/engine/` imports stance), but the label lives in Settings and provenance instead.
- [ ] The settlement comparison shows cash, NAV and outcomes for each stance run - **unmet**. Compare has NAV/cash series only, with no stance or outcome (`CompareScreen.tsx:123-205`; `protocol.ts:729-755`).
- [ ] The separability verdict is a measured value with its threshold, not prose alone - **unmet in the UI**. The engine has `separabilityPct`, `samples` and the 50% threshold (`conduct.ts:439-450`), but nothing displays it.
- [ ] Any settlement difference between stance runs is surfaced, not averaged away - **unmet**. No stance comparison exists; Compare never averages, but has nothing to diff.
- [ ] No run id, tool name or raw payload appears on the setup or fairness page; runs are compared by stance, seed and day - **unmet**. No such page exists, and Compare takes pasted run references and prints run ids (`CompareScreen.tsx:66-91,235-237`).
- [ ] The stance picker is a labelled radio group with a description and the fixed-rules line; the seed can be reused in one action - **unmet**. No picker; seeds are plain text inputs (`start-farm-screen.tsx:128-137`; `PlayScreen.tsx:440-449`; `AIScreen.tsx:569-578`).
- [ ] The fairness bundle shows the measured separability, its threshold and the sample size, not prose alone - **unmet**. No bundle exists.
- [ ] The stance label appears in the run header and fairness bundle only, and a tool payload viewer shows no stance field - **unmet**. The header has no stance (`protocol.ts:1072-1106,219-228`), there is no bundle, and no payload viewer exists (`RunDetail.tsx:71-96`).
- [ ] At 360 px the comparison table has no horizontal overflow, targets are 44 px, and axe is clean with the fairness page open - **unmet / unverified static**. No fairness page; shared controls are 24-36 px (`button.tsx:21-30`); axe cannot be checked statically.

## Core dependencies (out of scope)

- Stance labels, directives and the fixed-rules sentence are engine-owned (`runner/stance.ts:6-18,37-68`); the UI displays them and never invents a style.
- Separability measurement and the 50% threshold are engine-owned (`runner/conduct.ts:433-450,508-539`); the UI displays the verdict and never computes its own.
- Conduct profile derivation and the persona matrix are engine-owned (`runner/conduct.ts:394-430`; `runner/personas.ts:63-283`).
- Settlement values (NAV breakdown, cash bucket, outcome) come from the engine (`engine/scoring.ts:63-64,1135-1155`); the comparison table displays them and does not reconcile them.
- The V1 fairness gate pins stance and reads separability (`validity/gates.ts:48-68,712-833`; `validity/production-verifiers.ts:223-237`); the dashboard shows its verdict and never re-evaluates it.
- A per-run stance flag on `farmbench run`/`season` is a core CLI change (only `play` has one, `cli/commands/play.ts:50-53`); until it exists the server can pass `FARMBENCH_STANCE` in the child environment.
- Same-seed grouping and fairness persistence need a server projection; until it exists the cockpit shows only single-run labels.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
