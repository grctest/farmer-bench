# Stance-freeze farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/11-stance-freeze-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine can label a run with a prompt-only conduct stance and already computes a measured separability report, but no dashboard mode offers a conduct picker, a fairness page or a settlement comparison, and a run's stance is absent from the run header and manifest; it survives only in server settings and result provenance.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/11-stance-freeze-farmer.e2e.ts` · 12 expected · 0 unexpected · 0 flaky · 216 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The stance label appears in the fairness bundle and nowhere in the farm state | gap holds | gap: no fairness bundle exists and no conduct picker is offered anywhere in Guided Farm; the run header and manifest have no stance field at all [assertion: Error: expect(locator).toBeVisible() failed] |
| The settlement comparison shows cash, NAV and outcomes for each stance run | gap holds | gap: there is no settlement comparison strip, so no per-stance cash, NAV or outcome rows exist [assertion: Error: expect(locator).toBeVisible() failed] |
| The separability verdict is a measured value with its threshold, not prose alone | gap holds | gap: no separability measure or threshold is displayed anywhere in the Guided Farm - S2 shows buildStanceSeparabilityReport has no in-repo production caller, and S3 shows the shipped persona matrix returns separable: false against the 50% threshold [assertion: Error: expect(locator).toBeVisible() failed] |
| Any settlement difference between stance runs is surfaced, not averaged away | gap holds | gap: there are no stance runs to compare and no difference verdict; the fairness page does not exist [assertion: Error: expect(locator).toBeVisible() failed] |
| No run id, tool name or raw payload appears on the setup or fairness page; runs are… | gap holds | gap: no stance setup or fairness page exists, so there is no comparison by stance, seed and day [assertion: Error: expect(locator).toBeVisible() failed] |
| The stance picker is a labelled radio group with a description and the fixed-rules… | gap holds | gap: there is no stance radio group and no "same seed as this run" shortcut - S1 shows runPersona has no stance input, so the shipped harness cannot even run the same script across stances [assertion: Error: expect(locator).toBeVisible() failed] |
| The fairness bundle shows the measured separability, its threshold and the sample size,… | gap holds | gap: no fairness bundle exists with a measured separability, a threshold or a sample size - the report computes separabilityPct with a 50% threshold, but S2 shows nothing publishes it and S3 shows the only measured matrix fails it [assertion: Error: expect(locator).toBeVisible() failed] |
| The stance label appears in the run header and fairness bundle only, and a tool payload… | gap holds | gap: no run header carries a stance label and no tool payload viewer exists to show its absence - S5 adds that the stance is not persisted in the run manifest or FarmState, so the header could not read it [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the comparison table has no horizontal overflow, targets are 44 px, and axe… | gap holds | gap: there is no fairness page or comparison table to open, and dock controls are below 44 px [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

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
| Conduct picker with descriptions | no | no | no | Stance is accepted only by the session API (`protocol.ts:940`) and `farmbench play --stance` (`cli/commands/play.ts:44-53,114-125`); Settings shows one read-only row (`SettingsScreen.tsx:99`) |
| Rules and prices frozen | partial | partial | partial | Stances are prompt-only labels with a fixed-rules sentence (`runner/stance.ts:1-9,41-72`); no screen shows the frozen-rules evidence |
| Fairness bundle with label and verdict | no | no | no | `runner/conduct.ts:436-539` builds the separability report and `validity/gates.ts:693-760` gates it; no frontend file references either |
| Compare settlements across stances | no | no | partial | Compare aligns two runs by day and shows NAV/cash (`CompareScreen.tsx:105-205`; `CompareView` `protocol.ts:678-685`); no stance grouping or outcome column |
| Explain separability | no | no | no | No copy exists in the dashboard; the glossary has no entry (`glossary.ts:924-955`) |
| Label never leaks into tool results | partial | partial | partial | Stance is in result provenance (`runner/results.ts:199-210,545-580`) and the report renders it generically (`evidence-card.tsx:651-660`); no payload viewer confirms its absence |
| Settlement comparison strip | no | no | partial | The Score card shows opening/terminal NAV (`RunDetail.tsx:232-275`); Compare shows day series only |
| Run header shows stance | no | no | no | `RunDetail.tsx:285-305` lists ruleset, difficulty, observability and perturbation; `RunManifestView` has no stance (`protocol.ts:183-195`) |
| Empty state | no | no | no | No fairness surface exists |
| Different-seed warning | no | no | partial | Compare describes a seed mismatch (`CompareScreen.tsx:126-139`) |
| Rerun another stance on the same seed | no | no | no | The AI form has a seed field but no stance (`AIScreen.tsx:69-88,683-724`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- Stance is a real request field (`protocol.ts:940`), validated in the session manager (`sessions/manager.ts:1332-1333`) and stored in session meta (`:1385-1387`), but no dashboard form sends it: the Guided start screen sends only mode, participant, seed, days and blind seed (`start-farm-screen.tsx:45-62`), and the Manual play form the same plus practice (`PlayScreen.tsx:283-301`).
- The AI run and season job requests have observability and perturbation fields but no stance (`protocol.ts:860-895`; `AIScreen.tsx:683-724`), so an AI-run farm - the surface the prompt is about - cannot be given a stance at all from the dashboard.
- The separability report (`conduct.ts:436-539`) has a measured percentage, a 50% threshold, per-feature spread and duplicate groups, and the persona falsification report (`:541-605`) sits beside it, but nothing in `src/_astro` or `src/_elysia` reads `stanceSeparability`; it exists only in the validity evidence layer (`validity/evidence.ts:98`; `public/ops-runner.ts:8-15`).
- Compare is not stance-aware: `CompareView` carries run id, provider, model, autonomy, ruleset and catalog pin (`protocol.ts:659-685`), and the screen adds a `sameSeed` note (`CompareScreen.tsx:126-139`), but there is no stance, outcome or "identical" verdict.
- A run's stance is missing from the manifest: `RunManifest` persists ruleset, difficulty, observability and perturbation only (`persistence/run-manifest.ts:19-29`), and `RunManifestView` mirrors that (`protocol.ts:183-195`; `redact.ts:103-127`), so the header cannot show it even if the UI wanted to.
- There is no fairness page in Records (`records-dialog.tsx:7-115` is an id browser), no tool-result viewer with a "no stance field" note, and no copy explaining separability.

## Proposed UX

- **Conduct picker** on the AI run setup card, and a brief Manual equivalent: three radio cards - Direct, Patient, Curious - each with a sentence about tone and the fixed line "Rules, prices and results are identical". The full engine list stays behind "More styles" with plain descriptions; a Custom line appears only in Manual.
- **Run header crest**: the chosen stance as a small named crest beside the run id, never in the farm state.
- **Fairness page** in Records: a comparison table with one row per stance run - stance, seed, cash, NAV, outcome - and a single "identical" verdict when seed and settlement match; a "differs" row names the field and amount and links both run reports.
- **Fairness bundle** under the table: stance label, a separability meter with its numeric value, the threshold written in words ("50% of conduct signatures must differ"), the sample count, and a plain verdict ("the runs were clearly distinguishable in conversation but settled identically").
- **Tool result viewer**: any call opens with a footer "No stance field is present in this payload" and its call id, so a leak can be reported.
- **Primary flow:** pick a stance -> start two runs on the same seed -> watch the conversation differ -> open the comparison -> read the bundle -> rerun with another stance.
- **Empty state:** "No stance runs yet. Pick a conduct style and run the same seed to build fairness evidence."
- **Warnings:** "These runs used different seeds, so their settlements are not comparable" and "The fairness bundle is missing for this run - not recorded."

## Data and server needs

- Add `stance` to the AI run/season job request and its CLI argv (`protocol.ts:860-895`; `jobs/kinds.ts:60-120`), and expose it on the session view (`protocol.ts:968-1003` has no stance field).
- Persist stance in the run manifest and its view (`run-manifest.ts:19-29`; `protocol.ts:183-195`) so the header can read it without opening provenance.
- Expose `StanceSeparabilityReport` (samples, distinct signatures, percentage, threshold, duplicate groups) and the settlement fields per stance run through a fairness route or a `SeasonReportView` section (`protocol.ts:699-706`).
- A same-seed grouping query is needed to pair runs; `loadCompareSide` already reads the seed (`routes/runs.ts:303-349`) and `CompareView.sameSeed` is the honesty precedent.
- NAV and outcome come from engine settlement already exposed in reports; the UI must not reconcile them.

## Accessibility

- The separability meter carries a text value and the threshold in words, not a bar alone.
- Stance cards use a name plus a sentence, never colour or an icon alone.
- The comparison table has headers, a caption naming the seed, and tabular figures.
- Reduced motion: the meter fills without animation and the verdict appears in place.
- The fairness page is keyboard navigable, and closing a run detail returns focus to its row.
- "Separability" is explained once as "how easily an observer could tell the runs apart", with a glossary entry.
- At 360 px the stance cards and comparison table stack (one run per row group) with no horizontal overflow; cards and the rerun control are 44 px targets; axe reports no serious or critical violations with the fairness page open.

## Player mental model and learnability

- **Prerequisites:** a style of speaking is not a rule of the game, and the same seed can produce different conversations with the same settlement.
- **Likely misconception:** "A bolder stance will make more money." The comparison strip shows identical settlements when the seed and actions match.
- **First success:** running two stances on one seed and seeing the same settlement with a different conversation.
- **Teaching order:** what a stance is -> what it changes -> what it cannot change -> how fairness is measured -> how to compare runs.
- **Safe practice:** Practice runs (`PlayScreen.tsx:398-405`); stance experiments belong in the cockpit or Manual practice.

## Usability risks

- **The stance is assumed to change difficulty** - prevention: the fixed line on every card plus the identical settlement strip; recovery: the comparison names any real difference.
- **The separability verdict is read as a quality score** - prevention: copy says it measures conversational distinguishability, not quality; recovery: the transcript is one click away.
- **The label leaks into farm state** - prevention: the tool viewer states the absence of a stance field; recovery: any leak is reported with the call id.
- **Trust risk: the fairness bundle is a prose claim** - prevention: show the measured value, threshold and sample; recovery: link the raw run report.
- **A stance run is disabled with no reason** - prevention: an unavailable stance stays visible with the run types that support it; recovery: the picker offers a supported type or another stance.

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
- [ ] No run id, tool name or raw payload appears on the setup or fairness page; runs are compared by stance, seed and day.
- [ ] The stance picker is a labelled radio group with a description and the fixed-rules line, and the seed can be reused in one action.
- [ ] The stance label appears in the run header and fairness bundle only, and a tool payload viewer shows no stance field.
- [ ] At 360 px the comparison table has no horizontal overflow, targets are 44 px, and axe is clean with the fairness page open.

## Core dependencies (out of scope)

- Stance lines, persona runs, separability measurement and the threshold are engine-owned (`runner/stance.ts`, `runner/conduct.ts`); the UI displays the verdict and never computes its own.
- Settlement values come from the engine; the comparison table displays them and does not reconcile them.
- Same-seed grouping and fairness persistence need a server projection; until it exists the cockpit shows only single-run labels.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
