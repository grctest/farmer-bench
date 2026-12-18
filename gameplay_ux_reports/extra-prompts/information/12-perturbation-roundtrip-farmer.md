# Perturbation-roundtrip farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Guided Farm does not support this prompt: there is no Practice Lab, no renamed-labels toggle, no translation log and no state comparison, and a Guided session cannot even be marked practice, let alone renamed. Manual is barely further along - it has the practice checkbox and a free-text seed, but no perturbation control anywhere on its run form. The AI cockpit is the one partial surface: a bare five-id profile select hides in the Advanced block, the run manifest prints the profile beside a single state hash, and the transcript shows canonical tool names only. The engine's translation is real (`src/farmbench/runner/perturbation.ts`) and canonicalises calls before dispatch, but no screen shows an alias resolving to its action, and no two runs can be compared row by row. Guided Farm: not supported. Manual: not supported. AI cockpit: partial.

## What the prompt asks for

- A practice-only "renamed labels" mode that renames the prompt view and never the farm state.
- Per-call translation: every renamed call shown with the canonical tool and the arguments that were restored.
- Same seed and same calls producing the same fields, work orders and cash under every profile.
- A comparison that catches a silent mismatch and names the call and the field.
- No alias ever appearing in farm state, work orders or alerts.
- Learning what an action does regardless of its label.
- A Practice Lab switch with a one-line explanation and an example; a translation log; a baseline/renamed/verdict comparison card; a field status viewer with an alias note; a mismatch banner with a report; an empty state; a profile warning; rerunning a day under another profile.
- Control specificity: described profiles, a bounded seed with a dice button and a "same seed" lock, comparison filters, and pickers instead of typed ids.
- Accessibility: a real table for the log, words plus icons for same/differs, a captioned row-by-row comparison, a labelled switch, a keyboard path, 360 px stacking, 44 px targets and an axe-clean comparison.
- An in-dialog receipt (seed, profile pair, rows compared, verdict) and a mismatch report that returns a receipt id.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Try renamed labels safely | no | no | partial | The AI job form has a bare profile select (`AIScreen.tsx:545-568`); the session API accepts no profile (`protocol.ts:1033-1048`) and `SessionView` reports none (`protocol.ts:1072-1106`); only the terminal `farmbench play --perturbation` can set one for a human (`cli/commands/play.ts:43-47,113-125`) |
| See the translation (alias → canonical + arguments) | no | no | no | The engine translates before dispatch (`providers/session.ts:1117-1124`, `runner/play.ts:221-227`), then persists canonical names only, with argument hashes and no arguments (`providers/session.ts:1120-1124,1247`; `protocol.ts:607-614`; `RunDetail.tsx:89-93`) |
| Keep state identical across profiles | no | no | partial | One manifest state hash with nothing to compare it to (`RunDetail.tsx:382`); Compare knows seed and ruleset but not perturbation (`protocol.ts:729-755`; `routes/runs.ts:947-960`) |
| Catch a silent mismatch | no | no | no | No comparison or mismatch banner exists; Verify checks one run against its own manifest (`RunDetail.tsx:258-307`) |
| Never leak the alias | partial | partial | partial | Calls are canonicalised before dispatch (`perturbation.ts:180-201`), but the profile id itself is raw in Settings (`SettingsScreen.tsx:133-136`), the manifest (`RunDetail.tsx:373-376`) and the job command line (`jobs/kinds.ts:67-70`); no payload viewer proves the alias is absent |
| Learn the actions, not the names | partial | partial | partial | `toolLabel` humanises canonical ids (`tool-labels.ts:51-68`), yet raw names label journal receipts and the inbox (`journal-panel.tsx:350,412,533`) and every tool-drawer row (`tool-index-dialog.tsx:40-43`); nothing pairs an alias with its action |
| Practice Lab toggle with explanation | no | no | no | No Practice Lab exists; Guided's start form sends no practice flag (`start-farm-screen.tsx:44-55`) and the only practice entry is Manual's checkbox (`PlayScreen.tsx:432-439`) |
| Translation log table | no | no | no | No component; the journal has no calls tab (`journal-panel.tsx:98-115`) |
| State comparison card (fields/orders/cash) | no | no | partial | Compare charts NAV and cash by day (`CompareScreen.tsx:106-205`); RunDetail's replay diff lists sections with count summaries only (`RunDetail.tsx:552-587`; `routes/runs.ts:231-301`) |
| Field status viewer with alias note | no | partial | no | The Field desk opens canonical records (`GameScreen.tsx:1038-1041`) with no alias note |
| Mismatch banner and report receipt | no | no | no | No report route; the Integrity desk's Report copies to the clipboard and stamps localStorage with no receipt id (`integrity-desk.tsx:1298-1305`; `integrity-plan.ts:770-782`) |
| Empty state and profile warning | no | no | no | No surface states either copy |
| Rerun a day under another profile | no | no | partial | AI jobs can share a seed and differ by profile (`AIScreen.tsx:368-377,569-578`) but there is no grouping, replay or comparison view |
| Described profiles and bounded seed | no | no | partial | Options are five bare ids (`AIScreen.tsx:556-566`); engine descriptions never reach a client (`perturbation.ts:35-64`); seeds are free text, comma separated (`AIScreen.tsx:569-578`; `PlayScreen.tsx:440-448`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: none of the six gaps the previous report named is closed. Re-checked today: the session form still accepts no profile (`protocol.ts:1033-1048`), the profile still appears only as raw manifest/settings/argv text (`RunDetail.tsx:373-376`; `SettingsScreen.tsx:133-136`; `jobs/kinds.ts:67-70`), the alias is still discarded before persistence (`providers/session.ts:1117-1124`), Compare still has no fields/orders/cash verdict and no profile input (`CompareScreen.tsx:106-205`), and the cockpit's profile list is still hardcoded (`AIScreen.tsx:556-566`). The one partial movement is seed identity in Compare: it now labels matching or mismatched seed commitments and mixed rulesets (`CompareScreen.tsx:127-152`), but it still cannot see the perturbation profile, so a baseline-versus-renamed pair is not identified as such.

- **[Critical] Renamed-label play cannot be started from the Guided Farm or the Manual dashboard.** `CreateSessionRequestSchema` has `practice` but no `perturbation` (`protocol.ts:1033-1048`); `SessionView` reports ruleset, difficulty and observability but no profile (`protocol.ts:1072-1106`); the Guided start form sends neither practice nor a profile (`start-farm-screen.tsx:44-55`); the Manual form has the practice checkbox and a free-text seed only (`PlayScreen.tsx:432-457`). The only human entry is the terminal `farmbench play --perturbation` (`cli/commands/play.ts:43-47,113-125`). The prompt's loop begins at the Practice Lab toggle, so no player can reach the experience at all.

- **[High] The translation is never shown; the alias is discarded before it can be logged.** `translatePerturbedCall` runs at the provider boundary (`providers/session.ts:1117-1124`; `runner/play.ts:221-227`), then the transcript stores `canonicalCalls.map((call) => call.name)` and argument hashes (`providers/session.ts:1120-1124,1192,1247`). `TranscriptEntryView` publishes names only (`protocol.ts:607-614`) and RunDetail prints them joined in monospace (`RunDetail.tsx:89-93`). No field of `TurnResultView` carries the alias (`protocol.ts:4790-4823`). Worse, the play history records the submitted (possibly renamed) name (`runner/play.ts:228-233`), so the one human-readable record of a call keeps the alias rather than the canonical name - the reverse of what the prompt asks.

- **[High] There is no profile-pair state comparison, and the existing diff cannot carry a verdict.** `CompareRunHeader` has no perturbation (`protocol.ts:729-738`) and `CompareView` compares only seed and ruleset (`protocol.ts:748-755`; `routes/runs.ts:947-960`). The replay diff is single-run and section-level (`RunDetail.tsx:552-587`), and `arraySummary` reports only lengths (`routes/runs.ts:296-301`), so a changed array of equal length reads "12 -> 12". The manifest state hash is a single value with no baseline (`RunDetail.tsx:382`). A "same" verdict has no evidence behind it and a "differs" verdict could not name the field.

- **[High] The profile picker is a bare id list, hidden in Advanced and absent from the pre-launch brief.** `AIScreen.tsx:556-566` hardcodes the five ids; the descriptions in `PERTURBATION_PROFILES` (`perturbation.ts:30-69`) are imported nowhere in `_astro` or `_elysia`; the Strategy brief (`AIScreen.tsx:657-690`) lists provider, model, horizon, session span and seeds but not the profile, so the deal is not visible before launch. The same bare id is all Settings and RunDetail show (`SettingsScreen.tsx:133-136`; `RunDetail.tsx:373-376`).

- **[Medium] Seed handling does not meet the prompt's control contract.** Play and Guided seed inputs are unbounded free text (`PlayScreen.tsx:440-448`; `start-farm-screen.tsx:130-136`), the AI form's is a comma-separated string (`AIScreen.tsx:569-578`), there is no dice button and no "same seed" lock, and RunDetail states "No seed is exposed" (`RunDetail.tsx:360-362`) even though a visible human session exposes one (`protocol.ts:1085-1086`). A comparison verdict can therefore name the seed for human runs but not for AI runs.

- **[Medium] Guided Farm has no practice entry at all.** `start-farm-screen.tsx:44-55` never sends `practice`, so the "Practice · unranked" badge (`farm-summary.tsx:297-301`) and the branching affordances (`PlayScreen.tsx:507-528`; `history-desk.tsx:644-648`) are unreachable from Guided. A practice session created in Manual can be opened in Guided by URL because `GameScreen` loads any session id (`GameScreen.tsx:198-210`), but no product path leads there. The prompt's "safe practice" prerequisite has no Guided mode to be safe in.

- **[Medium] A renamed submission would be rejected on the human path, because only the provider path translates.** `dayOptions()` for human sessions passes no perturbation (`manager.ts:944-968`) and the HumanProvider returns submitted calls unchanged (`human-provider.ts:62-78`); `translatePerturbedCall` is wired only into the AI provider session (`providers/session.ts:1117-1119`) and the CLI play helper (`runner/play.ts:221-227`). A `_v2` name from a future renamed UI would reach the dispatcher as `UNKNOWN_TOOL`.

- **[Medium] No mismatch report with a receipt id; the existing report pattern stops at the clipboard.** `markFindingReported` writes a timestamp to localStorage and the Report handler copies text to the clipboard (`integrity-plan.ts:770-782`; `integrity-desk.tsx:1298-1305`). The prompt's "a mismatch report returns a receipt id" cannot be satisfied by this pattern.

- **[Medium] Raw tool ids remain row labels on player surfaces, so an alias would be rendered verbatim.** Journal receipt rows use `result.name` (`journal-panel.tsx:350,412`), inbox rows use `entry.tool` (`journal-panel.tsx:533`), the tool drawer prints `action.toolName` in monospace (`tool-index-dialog.tsx:40-43`), and Guided journal lines start with the tool name (`GameScreen.tsx:550`). The action dialog already does better with `toolLabel` (`action-dialog.tsx:1000`), so the inconsistency is internal, not unavoidable. The known-leak ratchet still carries `get_elevator_slots` (`ux_playwright/support/probes.ts:70`, sourced from `info-desk.tsx:617`).

- **[Low] "Perturbation" is never explained in player language.** The glossary has no entry, Settings shows the raw id (`SettingsScreen.tsx:133-136`), and the AI select sits under Advanced with no "prices, rules and results are unchanged" warning (`AIScreen.tsx:522-568`).

- **[Low] The profile id set has several authorities and no published one for the client.** `runner/perturbation.ts:9-14,30-74`, `engine/state/advanced-systems-state.ts:6-15` (whose comment claims a "single authority"), `_elysia/app/src/protocol.ts:75-80`, and the client's hardcoded copy (`AIScreen.tsx:556-566`). Descriptions live only in the runner copy.

- **[Low] The profile is missing from run identity in lists and Compare side cards.** `RunListItem` has no profile (`protocol.ts:191-207`) and Compare's side cards list provider, model, ruleset, catalog pin, day, NAV and cash only (`CompareScreen.tsx:239-254`), so two runs cannot be told apart by profile when choosing them.

## Proposed UX

- **Practice Lab entry (Guided).** A "Practice lab" panel in the right-hand tray (`GameTray`, `game-tray.tsx:20-89`), using the existing `lockedReason` pattern (`game-tray.tsx:9-13,61-63`) while the season is scored: "Practice Lab is closed in a scored season - it opens in Practice." Once open it holds a "Renamed labels" switch ("Use renamed labels for this run"), the sentence "Labels change; actions do not", and one example: "'Check the paddock' still opens the field status." The switch defaults off and is enabled only in practice.

- **Profile picker.** Replace the five hardcoded ids (`AIScreen.tsx:556-566`) with a server-published list. Each option reads like "Renamed labels - tool names get a stable alias, e.g. `get_field_status` → `get_field_status_v2`" and "Metric areas - hectares are shown and acres are submitted, e.g. 5.02 ha → 12.4 acres". The same picker serves the Practice Lab and the AI form, and the Strategy brief (`AIScreen.tsx:657-690`) gains a "Labels" row naming the choice.

- **Seed field.** An integer input with a dice button, defaulted to the current run's seed when the session exposes it (`SessionView.seed`, `protocol.ts:1085-1086`), with a visible min/max and a "Same seed" lock that survives "Rerun under another profile". When the seed is hidden the field says "seed hidden for this run" instead of inventing one.

- **Play one practice day.** The lab starts (or branches, like the practice branch at `manager.ts:1478-1566`) a practice run with the chosen profile. Chore labels and the tool drawer show the renamed names; every farm value, work order and alert stays canonical.

- **Translation log.** A "Calls" tab in the journal (`JournalPanel` tabs, `journal-panel.tsx:98-115`): one row per submitted call with the alias as a mono chip, an arrow, the farmer label (`toolLabel`, `tool-labels.ts:66-68`), and named argument fields showing both views where they differ ("area shown 5.02 ha · submitted 12.4 acres"). Expanding a row shows the canonical receipt and the state hash pair already carried by `ToolEnvelopeSummary` (`protocol.ts:4790-4813`). The alias is never the row label. Empty state: "No renamed runs yet. Turn on renamed labels and play a day to build a comparison."

- **State comparison card.** At the end of the day: a caption "Seed 42 · baseline vs renamed · 3 field rows, 7 work-order rows, 1 cash row compared", then columns Row | Baseline | Renamed | Verdict. Rows are the fields, work orders and cash; a verdict is a word plus icon - "same", "differs", "missing in renamed run". A differing row expands to the canonical records on both sides, with a "Report mismatch" button that carries the call id. The verdict row is the count of row verdicts, never a standalone "same".

- **Mismatch banner.** A `role="alert"` above the comparison: "This call was translated differently from the baseline" with the call id, both run links (`/runs?run=...`) and Report. Report returns a receipt id that lands in the journal.

- **Field status viewer.** The existing Field desk record (opened through `OfficeDialog` focus `{kind:'field', id}`, `GameScreen.tsx:1038-1041`) gains a footer: "Aliases are not stored in farm state", plus the profile pair that produced it.

- **AI cockpit.** RunDetail's manifest row (`RunDetail.tsx:373-376`) becomes a "Labels" card: the profile description, the renamed tool list (alias → canonical, server-published), and the seed when visible. Transcript rows (`RunDetail.tsx:89-93`) gain the translated call line. Compare gains a perturbation row per side and a `samePerturbation` verdict beside the seed/ruleset lines, with a warning banner when they differ, reusing the `sameRuleset` pattern (`CompareScreen.tsx:142-152`).

- **Primary flow:** Practice Lab → switch → profile → seed locked → play day → Calls tab → expand one row → end day → comparison → expand a differing row → report or rerun.

- **Warnings:** "This profile renames labels only; prices, rules and results are unchanged."

## Data and server needs

- `CreateSessionRequestSchema` (`protocol.ts:1033-1048`): add `perturbation?: PerturbationSchema` and pass it into `HumanSession`; `SessionView` (`protocol.ts:1072-1106`): add `perturbation?: PerturbationProfileId` beside `difficulty`/`observability`, and expose it on `TurnContext` (`protocol.ts:4723-4788`) if the UI must render aliases.
- Human turn translation: `dayOptions()` passes no perturbation today (`manager.ts:944-968`) and the HumanProvider returns submitted calls unchanged (`human-provider.ts:62-78`). Either pass the profile so `runProviderDay` translates at `providers/session.ts:1117-1119`, or translate in the turn queue - then record the alias pair.
- Translation-log persistence: `TranscriptEntryView.toolCalls` is names only (`protocol.ts:607-614`) while `toolCallArgHashes` (`providers/session.ts:1120-1124`) discards the alias and the arguments. Add a bounded per-call record `{alias, canonical, restoredArgs, resultCode, stateHashBefore?, stateHash?}` to the turn view or a session log endpoint.
- Published profile catalog: a `PerturbationProfileView {id, description, sampleRename}` in `protocol.ts`, sourced from `PERTURBATION_PROFILES` (`perturbation.ts:30-69`) and served by the config route (`routes/config.ts`), so the client stops hardcoding (`AIScreen.tsx:556-566`).
- Comparison: `CompareRunHeader` (`protocol.ts:729-738`) needs `perturbationProfile` and `stateHash`; `CompareView` (`protocol.ts:748-755`) needs `samePerturbation` and row-level sections. The compare route already opens both run stores (`routes/runs.ts:909-921`) and can read manifests with `readManifest` (`routes/runs.ts:98-124`); `diffStates` already compares fields, finance, work orders, obligations and events (`routes/runs.ts:231-294`) but must publish per-row entries instead of `arraySummary` counts (`routes/runs.ts:296-301`). Match day/phase pairs from `commitRows` (`protocol.ts:800-807`).
- Seed: human sessions expose it when visible (`protocol.ts:1085-1086`); AI manifests do not (`RunManifestView`, `protocol.ts:219-228`; `RunDetail.tsx:360-362`). A verdict that names the seed for AI runs needs the season manifest or attempt record to carry it, or must say "seed not published".
- Report route: a small `POST /api/runs/:runRef/mismatches` storing profile pair, call id, field and both values, returning `{receiptId}`; the current report is clipboard plus localStorage (`integrity-plan.ts:770-782`).
- Availability: the dashboard has no writer for the server default profile - it is env-only (`settings.ts:150-151,224-226`) and read-only in Settings (`SettingsScreen.tsx:133-136`). If the Practice Lab should not depend on env, the session request has to carry the profile.

## Accessibility

- The translation log is a table with Alias, Canonical action and Arguments as separate columns and a caption naming the day and seed; the arrow is `aria-hidden` and the row's accessible name reads "renamed X, canonical Y".
- "Same", "differs" and "missing" use words plus icons, never colour alone.
- The comparison card is readable row by row: one row per record, row headers with `scope="row"`, and a caption "Seed 42, baseline vs renamed".
- The toggle is a labelled switch (`role="switch"`, `aria-checked`) whose state is also text ("Renamed labels: on"), and a disabled switch shows its reason as visible text, not only a `title`.
- Reduced motion: the alias-to-canonical arrow does not animate; both names are present from the start.
- Keyboard path: Practice Lab → toggle → profile → seed → play → Calls tab → row → comparison → field record, with Escape closing the log back to the tray.
- At 360 px the comparison stacks Baseline, Renamed and Verdict under each row label with no horizontal overflow; the toggle, Rerun and Report controls are 44 px targets; axe reports no serious or critical violations with the comparison open. These are unverified static until the surface exists; note that the action chips are compact (`py-1.5`, `action-dock.tsx:67`) and existing evidence chips use 10-11 px mono text (`journal-panel.tsx:552-558`; `outcome-banner.tsx:320-341`), so the new card should not copy those styles.
- The mismatch banner is `role="alert"`, focus moves to it, and the report button's accessible name includes the call id.
- Distinguish alias from canonical in text ("shown as" / "really"), not only by the mono chip.

## Player mental model and learnability

- **Prerequisites:** a name is not a behaviour; the player has already met tool labels and receipts in Guided.
- **Likely misconception:** "A renamed tool is a different tool - or a new unlock." The log pairs every alias with its canonical action and the comparison proves the same state.
- **First success:** one renamed call resolves to a familiar action ("Check the paddock" opens the field status).
- **Teaching order:** what changes (labels) → what does not (prices, rules, results) → how a call is translated → how state is compared → what a mismatch means → how to report it.
- **Safe practice:** practice only; the toggle is never in a scored season, and the Guided start form must first offer practice at all.

## Usability risks

- **The player believes the renamed run is a different game** - prevention: the toggle's explanation and the same-state verdict; recovery: the comparison opens row by row.
- **An alias is mistaken for a new unlock** - prevention: every alias is paired with its canonical name in the log and the tool drawer lists canonical actions; recovery: the log row links to the real action.
- **A real mismatch is dismissed as cosmetic** - prevention: the banner names the call and the state field; recovery: one report files it with both run links.
- **Trust risk: the comparison says "same" without evidence** - prevention: the verdict is the row count and expands to rows; recovery: each row links to the canonical record.
- **A missing row is read as a match** - prevention: "missing in renamed run" with the field and amount, never blank or skipped; recovery: the banner names the row and files it.
- **The renamed toggle is disabled with no reason** - prevention: "Practice only" text and a link to the Practice Lab; recovery: the profile select names where it is supported.
- **An alias leaks into the journal** - prevention: store canonical calls in the journal and keep the alias pair only in the translation log; the journal currently stores submitted calls verbatim (`GameScreen.tsx:555`).

## Emotional experience and pacing

- **Before:** playful curiosity, like reading a menu in another language.
- **During:** the small puzzle of matching an alias to a familiar action, with the day staying calm at juice level 1.
- **After:** confidence when the ledger matches; a sharp, useful suspicion when it does not.
- **Peak and ending:** the peak is the moment a renamed call resolves to the action you meant; the ending is the comparison card closing the loop. Remove the fear that a label change quietly changed the farm.

## Juice and feedback moments

- **Alias translated** (level 1): the arrow in the log resolves from the alias to the canonical name; reduced motion: both names appear statically; sound: none.
- **State comparison matches** (level 2): the verdict row stamps "same state" after the rows settle; reduced motion: static stamp; sound: one soft click, opt-in.
- **Mismatch found** (level 2): the banner marks the differing row and field; reduced motion: static mark; sound: none.

## Open questions

- Is renamed-label play fun for students, or purely a benchmark-integrity tool? If the latter, the log should be a review surface rather than a game panel.
- How much of the translation log should a player see before it becomes technical noise - one row per call, or only calls that changed something?
- Should the comparison show hashes, human-readable rows, or both - and is a hash enough for trust when the engine publishes no arguments?
- Should the practice run branch the current farm (the History desk pattern) or start fresh from the same seed? Branching exists only for Manual practice (`PlayScreen.tsx:507-528`), so this is a real product choice.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - **Unmet:** there is no Practice Lab or renamed-labels toggle (`start-farm-screen.tsx:44-55`; `PlayScreen.tsx:432-439`), and raw tool names remain as row labels (`journal-panel.tsx:350,533`; `tool-index-dialog.tsx:40-43`).
- [x] Every expensive or irreversible action has a preview and a confirmation. - **Met** in Guided: the action dialog stages step → preview → receipt with a preview digest compared to the live state hash (`action-dialog.tsx:115,483-489,537-547`).
- [x] The result is visible in the journal/inbox and can be inspected. - **Met:** the turn receipt and inbox rows carry the result, code and details (`journal-panel.tsx:344-428,518-595`; `protocol.ts:4790-4823`).
- [ ] Every renamed call is logged with its canonical tool and restored arguments. - **Unmet:** the alias is dropped at translation (`providers/session.ts:1117-1124`), and the transcript keeps names plus argument hashes only (`protocol.ts:607-614`; `RunDetail.tsx:89-93`).
- [ ] The same seed and calls produce the same fields, orders and cash under every profile. - **Unmet in the UI:** no profile pair can be run or compared; Compare has no profile input (`protocol.ts:729-755`; `routes/runs.ts:947-960`). The engine round trip itself is out of scope and unverified here.
- [ ] A renamed label never appears in farm state, work orders or alerts. - **Unmet as a verifiable player claim:** canonical calls reach dispatch (`perturbation.ts:180-201`), but no surface proves it and the journal stores submitted calls verbatim (`GameScreen.tsx:555`), so a renamed UI would leak the alias into the record.
- [ ] Any state difference between profiles is surfaced with the call and the field. - **Unmet:** there is no profile comparison or mismatch banner.
- [ ] No call id, alias or raw JSON appears as the primary label; each log row shows alias → canonical farmer name with arguments in named fields. - **Unmet:** there is no translation log, and the existing surfaces show raw names (`journal-panel.tsx:350,533`; `tool-index-dialog.tsx:40-43`).
- [ ] The seed is bounded and defaulted to the current run, and the profile picker describes each profile in words. - **Unmet:** free-text seeds (`PlayScreen.tsx:440-448`; `AIScreen.tsx:569-578`), no dice or lock, bare profile ids (`AIScreen.tsx:556-566`), no descriptions in any client (`perturbation.ts:30-69`).
- [ ] The comparison verdict names the seed, the profiles and the row counts, and expands to row-level same/differs. - **Unmet:** no comparison exists; Compare shows NAV/cash series only (`CompareScreen.tsx:106-205`).
- [ ] A differing or missing row is surfaced with its field and amount, never averaged into "same". - **Unmet:** the frame diff reports section summaries and array lengths only (`routes/runs.ts:296-301`; `RunDetail.tsx:552-587`).
- [ ] At 360 px the comparison has no horizontal overflow, targets are 44 px, and axe is clean with it open. - **Unmet:** there is no comparison card to open; target sizes and axe results are unverified static.
- [ ] The mismatch report returns a receipt id. - **Unmet:** the existing report copies to the clipboard and stamps localStorage (`integrity-desk.tsx:1298-1305`; `integrity-plan.ts:770-782`).
- [ ] A regression test fails if a raw alias or raw tool id reaches a player surface. - **Unmet for aliases:** the ratchet exists for tool names (`ux_playwright/support/probes.ts:70`) and the spec asserts no `_v2` in the farm and journal (`ux_playwright/specs/extra-prompts/information/12-perturbation-roundtrip-farmer.e2e.ts:60-80`), but no unit test covers a translation row or a profile-pair comparison.

## Core dependencies (out of scope)

- The rename map, call translation and canonical state are engine-owned (`src/farmbench/runner/perturbation.ts`); the UI displays the translation and never performs its own rename.
- State comparison is a read of canonical records; the UI diffs them but does not reconcile or repair them.
- Engine-side limits that bound any UI: the `renamed` interface is applied to the `Available tools:` line and provider schemas (`prompt.ts:644-648,1072-1085`) while the core-args cheat-sheet keeps canonical names (`prompt.ts:982`); `units` translation is invoked without `unitsHint` (`providers/session.ts:1118`; `runner/play.ts:225`), so hectare values under acre keys do not convert; `verifyProfileParity` has a gate hook but no production verifier (`validity/gates.ts:138,672-710`); no committed baseline-versus-renamed hash artifact exists.
- Seed withholding from AI manifests (`RunDetail.tsx:360-362`) and the persisted transcript contract (`protocol.ts:607-614`) are engine/persistence decisions; the UI cannot reconstruct arguments or seeds it was never sent.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
