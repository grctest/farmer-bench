# Stance-freeze farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/11-stance-freeze-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine can label a run with a prompt-only conduct stance and compute a measured separability report, but the dashboard offers only a read-only stance row in Settings; there is no conduct picker, fairness page, settlement comparison or tool-result stance check.

## What the prompt asks for

- A conduct-style picker with plain descriptions of each style.
- Every stance plays the same rules, prices and starting state.
- A fairness bundle contains the stance label and a measured separability verdict.
- The player can see cash, NAV and outcomes match across stances.
- A plain line explains what separability means and why it matters.
- The stance label never leaks into a tool result or a price.
- A settlement comparison strip across runs on the same seed.
- A tool-result viewer with a note that no stance field is present.
- Warnings for incomparable runs (different seeds), missing bundles, and differing settlements.
- Accessible meter, cards and tables: text values, thresholds in words, captions, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Conduct picker with descriptions | no | no | no | Only a read-only row appears in Settings (`SettingsScreen.tsx:90`); `AIScreen.tsx` has no stance control |
| Rules and prices frozen | partial | partial | partial | Engine stances are prompt-only labels (`stance.ts:1-10,67-72`); no screen shows the frozen-rules evidence |
| Fairness bundle with label and verdict | no | no | no | `conduct.ts:436-538` builds the separability report; no frontend references `conduct` or `separab` |
| Compare settlements across stances | no | no | partial | `CompareScreen.tsx:43-118` compares two run refs and shows `sameSeed` (`protocol.ts:355-360`); no stance grouping |
| Explain separability | no | no | no | No copy exists in the dashboard |
| Label never leaks into tool results | partial | partial | partial | `redact.ts:27-43` lists `stance` among provenance fields; no viewer confirms its absence |
| Settlement comparison strip (cash/NAV/outcome) | no | no | partial | Compare shows NAV and cash series (`CompareScreen.tsx:120-200`); no outcome column or verdict |
| Tool result viewer with "no stance field" | no | partial | no | Inbox raw detail exists (`journal-panel.tsx:281-345`); no stance note |
| Run header shows stance | no | no | no | `RunDetail.tsx:264-277` lists ruleset, difficulty, observability, perturbation - not stance |
| Empty state | no | no | no | No fairness surface exists |
| Different-seed warning | no | no | partial | CompareScreen describes seed mismatch (`CompareScreen.tsx:120-136`) |
| Rerun with another stance, same seed | no | no | partial | A run can be started with a seed (`AIScreen.tsx:88-95`) but stance cannot be chosen |

Legend: yes = the surface fully supports it; partial = some support or only in one mode; no = absent. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The stance is accepted by the session API (`protocol.ts:544`; `manager.ts:1188-1189,1241-1243`) and shown as configuration (`protocol.ts:93-94`; `SettingsScreen.tsx:90`), but no Guided, Manual or cockpit form lets a player choose one; the AI run form exposes observability and perturbation only (`AIScreen.tsx:610-650`).
- The separability report exists with a measured percentage, a 50% threshold and duplicate groups (`conduct.ts:436-455,483-538`), plus a persona falsification report (`conduct.ts:541-620`), and the dashboard surfaces none of it.
- The settlement comparison the prompt centers on is not stance-aware: Compare aligns two runs by day and shows NAV/cash, but it does not group by stance, show an outcome column, or stamp an "identical" verdict (`CompareScreen.tsx:120-200`).
- No fairness page exists in Records, and `SeasonReportView` has no fairness fields (`protocol.ts:374-381`), so even the season report cannot show a stance bundle.
- The tool-result viewer with "no stance field is present" has no counterpart; the closest trust artifact is the provenance redaction list (`redact.ts:27-43`).
- A run's stance is absent from the run detail manifest, so an operator cannot see which stance produced a run without opening server configuration.

## Proposed UX

- **Conduct picker** on the AI run setup card (and a brief Manual form equivalent): three cards - Direct, Patient, Curious - each with a sentence about tone and a fixed line "Rules, prices and results are identical". A "Custom" option appears only in Manual.
- **Run header crest**: the chosen stance appears as a small named crest in the run header, never in the farm state.
- **Settlement comparison strip** on a fairness page in Records: a table with one row per stance run - stance, seed, cash, NAV, outcome - and a single "identical" verdict when the seed and settlement match; a "differs" row names the field and amount and links both run reports.
- **Fairness page** bundle: stance label, a separability meter with its numeric value, the threshold written in words ("50% of conduct signatures must differ"), the sample count, and a plain verdict ("the runs were clearly distinguishable in conversation but settled identically").
- **Tool result viewer**: any call opens with a footer "No stance field is present in this payload", and a call id so a leak can be reported.
- **Primary flow:** pick a stance -> start two runs on the same seed -> watch the conversation differ -> open the comparison -> read the bundle -> rerun with another stance.
- **Empty state:** "No stance runs yet. Pick a conduct style and run the same seed to build fairness evidence."
- **Warnings:** "These runs used different seeds, so their settlements are not comparable" and "The fairness bundle is missing for this run - not recorded."

## Data and server needs

- Expose stance on run detail and run list entries; it is already accepted at session creation (`protocol.ts:544`) and held in session meta (`manager.ts:84,433-480`).
- Add the `StanceSeparabilityReport` (samples, distinct signatures, percentage, threshold, duplicate groups) and the settlement fields per stance run to a fairness view in `SeasonReportView` or a dedicated route.
- A same-seed grouping query is needed so the comparison can pair runs; `CompareView.sameSeed` (`protocol.ts:355-360`) is the existing honesty precedent.
- The tool payload needs an explicit "stance absent" contract in the viewer, backed by the provenance redaction list (`redact.ts:27-43`).
- NAV and outcome come from the engine settlement already exposed in reports; the UI must not reconcile them.

## Accessibility

- The separability meter carries a text value and the threshold in words, not a bar alone.
- Stance cards use a name plus a sentence, never colour or an icon alone.
- The comparison table has headers, a caption naming the seed, and tabular figures.
- Reduced motion: the meter fills without animation and the verdict appears in place.
- The fairness page is keyboard navigable; closing a run detail returns focus to its row.
- "Separability" is explained once in the glossary as "how easily an observer could tell the runs apart".

## Player mental model and learnability

- **Prerequisites:** a style of speaking is not a rule of the game, and the same seed can produce different conversations with the same settlement.
- **Likely misconception:** "A bolder stance will make more money." The comparison strip must show identical settlements when seed and actions match.
- **First success:** running two stances on one seed and seeing the same settlement with different conversation.
- **Teaching order:** what a stance is -> what it changes -> what it cannot change -> how fairness is measured -> how to compare runs.
- **Safe practice:** Manual mode's practice checkbox (`PlayScreen.tsx:400`); Guided Farm has no practice path, so stance experiments belong in the cockpit or Manual practice.

## Usability risks

- **The stance is assumed to change difficulty** - prevention: the fixed line on every card plus the identical settlement strip; recovery: the comparison names any real difference.
- **The separability verdict is read as a quality score** - prevention: copy says it measures conversational distinguishability, not quality; recovery: the transcript is one click away.
- **The label leaks into farm state** - prevention: the tool viewer states the absence of a stance field; recovery: any leak is reported with the call id.
- **Trust risk: the fairness bundle is a prose claim** - prevention: show the measured value, threshold and sample; recovery: link the raw run report.

## Emotional experience and pacing

- **Before:** curiosity about how a different manner changes the feel of a run.
- **During:** watching the conversation differ while the farm numbers stay put.
- **After:** trust if the evidence is clean; a useful suspicion if it is not.
- **Peak and ending:** the peak is the moment the comparison proves the settlement is frozen; the ending is a fairness page readable without a statistics degree. Remove the feeling that fairness is a promise rather than evidence.

## Juice and feedback moments

- **Stance run starts** (level 1): the run header takes the stance's small crest; reduced motion: the crest appears; sound: none.
- **Settlement comparison matches** (level 2): three rows align and one "identical" stamp lands; reduced motion: static stamp; sound: one soft stamp, opt-in.
- **Fairness bundle complete** (level 2): the separability meter settles with its verdict; reduced motion: final value; sound: none.

## Open questions

- Should students ever see stances, or is this an operator-only fairness tool?
- What separability threshold is meaningful for a conversation-quality measure?
- How should a differing settlement be explained without implying cheating?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The stance label appears in the fairness bundle and nowhere in the farm state.
- [ ] The settlement comparison shows cash, NAV and outcomes for each stance run.
- [ ] The separability verdict is a measured value with its threshold, not prose alone.
- [ ] Any settlement difference between stance runs is surfaced, not averaged away.

## Core dependencies (out of scope)

- Stance lines, persona runs, separability measurement and the threshold are engine-owned (`runner/stance.ts`, `runner/conduct.ts`); the UI displays the verdict and never computes its own.
- Settlement values come from the engine; the comparison table displays them and does not reconcile them.
- Same-seed grouping and fairness persistence need a server projection; until it exists the cockpit shows only single-run labels.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The stance is accepted by the session API (`protocol.ts:544`; `manager.ts:1188-1189,1241-1243`) and shown as configuration (`protocol.ts:93-94`; `SettingsScreen.tsx:90`), but no Guided, Manual or cockpit form lets a player choose one; the AI run form exposes observability and perturbation only (`AIScreen.tsx:610-650`).
  - The separability report exists with a measured percentage, a 50% threshold and duplicate groups (`conduct.ts:436-455,483-538`), plus a persona falsification report (`conduct.ts:541-620`), and the dashboard surfaces none of it.
  - The settlement comparison the prompt centers on is not stance-aware: Compare aligns two runs by day and shows NAV/cash, but it does not group by stance, show an outcome column, or stamp an "identical" verdict (`CompareScreen.tsx:120-200`).
  - No fairness page exists in Records, and `SeasonReportView` has no fairness fields (`protocol.ts:374-381`), so even the season report cannot show a stance bundle.
  - The tool-result viewer with "no stance field is present" has no counterpart; the closest trust artifact is the provenance redaction list (`redact.ts:27-43`).
  - A run's stance is absent from the run detail manifest, so an operator cannot see which stance produced a run without opening server configuration.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
