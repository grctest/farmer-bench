# Perturbation-roundtrip farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a perturbation profile can be chosen for AI jobs and from the play CLI, the manifest records it, and the engine translates aliases and rewritten arguments back before dispatch; but the player never sees an alias resolved to its canonical action, there is no state comparison beyond one hash, and Guided Farm has no renamed-label toggle at all.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/12-perturbation-roundtrip-farmer.e2e.ts` · 12 expected · 0 unexpected · 0 flaky · 199 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every renamed call is logged with its canonical tool and restored arguments | gap holds | gap: the Practice Lab and its renamed-labels toggle do not exist in Guided Farm, so no translation log is kept [assertion: Error: expect(locator).toBeVisible() failed] |
| The same seed and calls produce the same fields, orders and cash under every profile | gap holds | gap: there is no perturbation profile selector and no state comparison card to prove two profiles settle the same - the round trip is sound for identical canonical calls (stage 5), but P2 shows the CLI probe cannot exercise a renamed call and P4 shows the V12 parity verifier has no implementation [assertion: Error: expect(locator).toBeVisible() failed] |
| A renamed label never appears in farm state, work orders or alerts | verified | passed end to end |
| Any state difference between profiles is surfaced with the call and the field | gap holds | gap: no per-profile comparison runs, so a difference cannot be surfaced with its call and field [assertion: Error: expect(locator).toBeVisible() failed] |
| No call id, alias or raw JSON appears as the primary label; each log row shows alias ->… | gap holds | gap: there is no translation log - the drawer lists canonical names only, with the raw tool name in monospace, never an alias -> canonical row; P3 adds that the renamed interface itself is applied only to the available-tools line and native schemas [assertion: Error: expect(locator).toBeVisible() failed] |
| The seed is bounded and defaulted to the current run, and the profile picker describes… | gap holds | gap: no perturbation profile picker or seed field exists in the Practice Lab [assertion: Error: expect(locator).toBeVisible() failed] |
| The comparison verdict names the seed, the profiles and the row counts, and expands to… | gap holds | gap: no comparison verdict row exists with a seed, profile pair and row counts [assertion: Error: expect(locator).toBeVisible() failed] |
| A differing or missing row is surfaced with its field and amount, never averaged into… | gap holds | gap: there is no row-level comparison, so a missing row cannot be shown as "missing in renamed run" [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the comparison has no horizontal overflow, targets are 44 px, and axe is… | gap holds | gap: there is no comparison card to open, and dock controls are below 44 px [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- A perturbation profile that renames the prompt view only, tried safely.
- Each renamed call shown as the canonical tool and restored arguments it became.
- The same seed and calls producing the same canonical state under every profile.
- A silent mismatch caught and shown, not averaged away.
- A renamed label never appearing in farm state, work orders or alerts.
- Learning what actions do regardless of their labels.
- A Practice Lab "renamed labels" toggle with a one-line explanation and example.
- A translation log table: alias, arrow, canonical tool, restored arguments.
- A state comparison card with baseline, renamed and verdict columns for fields, orders and cash.
- A field status viewer noting aliases are not stored in state.
- A mismatch banner with call id and report, an empty state, and profile warnings.
- Replaying the same day under each profile and comparing the set.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Try renamed labels safely | no | no | partial | The AI job form has a profile select (`AIScreen.tsx:701-724`); `PlayScreen.tsx` has no profile control, though the CLI `farmbench play --perturbation` can set one (`cli/commands/play.ts:44-53,113-125`); no Guided toggle exists |
| See the translation | no | no | no | `translatePerturbedCall` runs at the provider boundary (`providers/session.ts:1121`; `runner/play.ts:221-232`); nothing records or shows the alias |
| Keep state identical | partial | partial | partial | The engine contract is explicit (`runner/perturbation.ts:1-8`); `RunDetail.tsx:303` shows one manifest state hash with nothing to compare it to |
| Catch a silent mismatch | no | no | no | No comparison or mismatch banner exists |
| Never leak the alias | partial | partial | partial | Calls are canonicalised before dispatch (`perturbation.ts:183-204`); perturbation is listed as provenance (`redact.ts:36`); no viewer confirms a payload |
| Learn actions, not names | no | no | no | No surface pairs an alias with its action |
| Practice Lab toggle | no | no | no | There is no Practice Lab; practice is a checkbox (`PlayScreen.tsx:398-405`) |
| Translation log table | no | no | no | No component |
| State comparison card | no | no | partial | Compare aligns NAV and cash by day only (`CompareScreen.tsx:105-205`) |
| Field status viewer with alias note | no | partial | no | The field desk shows the canonical record; there is no alias note |
| Mismatch banner and report | no | no | no | No report path |
| Empty state and warnings | no | no | no | No surface |
| Replay a day under each profile | no | no | partial | Runs can share a seed and differ by profile (`AIScreen.tsx:69-88,701-724`), but there is no grouping or replay view |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The only control is the cockpit's perturbation select (`AIScreen.tsx:701-724`) or the CLI flag (`cli/commands/play.ts:44-53`); the Guided and Manual session form has no profile field (`CreateSessionRequest` `protocol.ts:933-948`), so a student playing `/game` cannot try renamed labels.
- The profile is visible only as a manifest row (`RunDetail.tsx:295-297`) and a read-only Settings row (`SettingsScreen.tsx:95-98`); the run header and timeline never mention it.
- The engine's translation is invisible. `providers/prompt.ts:678-682` rewrites the prompt's tool list and `:1089-1094` renames the tool schemas; `perturbation.ts:110-119` appends a suffix, `:121-135` strips it, and `:183-204` restores argument order and hectare inputs. The persisted transcript keeps canonical tool names only (`protocol.ts:541-548`), so no screen can show "renamed -> canonical".
- There is no state comparison. The manifest carries one hash (`RunDetail.tsx:303`), verify shows the latest snapshot hash (`:175-226`), and Compare has NAV/cash series but no fields, orders or cash verdict (`CompareScreen.tsx:105-205`).
- The AI form's profile list is hardcoded (`AIScreen.tsx:712-718`) instead of reading the published id set (`perturbation.ts:12-17,75-77`), which already has a second copy in the state layer (`engine/state/advanced-systems-state.ts:7-14`) - a drift risk for labels and descriptions.
- Alias leakage cannot be checked from the UI; the player must trust the translation rather than inspect a payload. There is no mismatch report and no "profile not available for this run type" state.

## Proposed UX

- **Practice Lab** entry in More Tools (Guided): a "Use renamed labels for this run" switch with the sentence "Labels change; actions do not" and one example ("'check the paddock' still means 'field status'"). Outside Practice the switch stays visible, disabled, with "Practice only" and a link to the Practice Lab.
- **Translation log drawer**: one row per call - renamed label, an arrow, the canonical action in farmer words, and the restored argument fields ("area shown as 5.0 ha -> submitted as 12.4 acres"). The arrow resolves in place; no animation is required for meaning.
- **State comparison card** after the day: three columns - Baseline, Renamed, Verdict - with rows for fields, work orders and cash; each row says "same" or "differs" in words, and a differing row expands to the canonical record. A missing row reads "missing in renamed run", never blank.
- **Field status viewer**: the canonical field record with the footer "Aliases are not stored in farm state."
- **Mismatch banner**: "This call was translated differently from the baseline" with the call id and a Report button; the report returns a receipt id in the journal.
- **Primary flow:** turn on renamed labels -> play one day -> open the log -> inspect a translated call -> finish the day -> read the comparison -> rerun the same day under another profile.
- **Empty state:** "No renamed runs yet. Turn on renamed labels and play a day to build a comparison."
- **Profile warnings:** "This profile renames labels only; prices, rules and results are unchanged."

## Data and server needs

- Record the raw alias and the canonical call per dispatch in the transcript entry view (`protocol.ts:541-548` currently carries canonical names only), or a bounded translation log beside it.
- Persist the profile pair, seed, row counts and verdict for a comparison; `RunManifestView` already carries `perturbationProfile` (`protocol.ts:183-195`), so the pairing is a projection over existing run metadata plus the seed read in `routes/runs.ts:303-349`.
- Surface a per-row field/cash comparison from canonical snapshots; the verify route already reads the latest snapshot (`routes/runs.ts:828-872`), and the replay frames are available (`RunDetail.tsx:311-512`).
- Expose the published profile ids and descriptions from one source (`perturbation.ts:33-77`) to the client instead of the hardcoded select options.
- A mismatch report needs a small server route or journal entry kind storing profile, call id, field and both values.

## Accessibility

- The translation log is a table with alias, canonical name and arguments as separate columns.
- "Same" and "differs" use words plus icons, never colour alone.
- The comparison card is readable row by row by a screen reader, with a caption naming the seed.
- Reduced motion: the arrow between names does not animate; the row appears.
- The toggle is a labelled switch with its state in text.
- "Perturbation" is explained once as "renaming the labels without changing the actions", with a glossary entry.
- At 360 px the comparison card stacks baseline/renamed/verdict per row with no horizontal overflow; the toggle, Rerun and Report controls are 44 px targets; axe reports no serious or critical violations with the comparison open.

## Player mental model and learnability

- **Prerequisites:** a name is not the same as a behaviour.
- **Likely misconception:** "A renamed tool is a different tool." The log shows the same canonical action and the comparison shows the same state.
- **First success:** making one renamed call and seeing it translated back to a familiar action.
- **Teaching order:** what is renamed -> what is not -> how a call is translated -> how state is compared -> what a mismatch means.
- **Safe practice:** Practice only; the toggle is never available in a scored season.

## Usability risks

- **The player believes the renamed run is a different game** - prevention: the toggle's explanation and the same-state comparison; recovery: the comparison opens row by row.
- **An alias is mistaken for a new unlock** - prevention: every alias is paired with its canonical name in the log; recovery: the tool drawer lists canonical actions only.
- **A real mismatch is dismissed as cosmetic** - prevention: the banner names the call and the state field; recovery: one report files it with both runs.
- **Trust risk: the comparison says "same" without evidence** - prevention: the verdict expands to the compared rows; recovery: each row links to the canonical record.
- **A missing row is read as a match** - prevention: a field absent from one side shows "missing in renamed run"; recovery: the banner names the row and files it.

## Emotional experience and pacing

- **Before:** playful curiosity, like reading a menu in another language.
- **During:** the little puzzle of matching an alias to a familiar action.
- **After:** confidence when the ledger matches; a sharp, useful suspicion when it does not.
- **Peak and ending:** the peak is the moment a renamed call resolves to the action you meant; the ending is a comparison card that closes the loop. Remove the fear that a label change quietly changed the farm.

## Juice and feedback moments

- **Alias translated** (level 1): the arrow in the log resolves from the alias to the canonical name; reduced motion: both names appear; sound: none.
- **State comparison matches** (level 2): the verdict row stamps "same state"; reduced motion: static stamp; sound: one soft click, opt-in.
- **Mismatch found** (level 2): the banner marks the differing row; reduced motion: static mark; sound: none.

## Open questions

- Is renamed-label play fun for students, or purely a benchmark integrity tool?
- How much of the translation log should a player see before it becomes technical noise?
- Should the comparison show hashes, or only human-readable rows?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every renamed call is logged with its canonical tool and restored arguments.
- [ ] The same seed and calls produce the same fields, orders and cash under every profile.
- [ ] A renamed label never appears in farm state, work orders or alerts.
- [ ] Any state difference between profiles is surfaced with the call and the field.
- [ ] No call id, alias or raw JSON appears as the primary label; each log row shows alias -> canonical farmer name with arguments in named fields.
- [ ] The seed is bounded and defaulted to the current run, and the profile picker describes each profile in words.
- [ ] The comparison verdict names the seed, the profiles and the row counts, and expands to row-level same/differs.
- [ ] At 360 px the comparison has no horizontal overflow, targets are 44 px, and axe is clean with it open.

## Core dependencies (out of scope)

- The rename map, call translation and canonical state are engine-owned (`runner/perturbation.ts`); the UI displays the translation and never performs its own rename.
- State comparison is a read of canonical records; the UI diffs them but does not reconcile or repair them.
- Persisting a translation log and a mismatch report is server work.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
