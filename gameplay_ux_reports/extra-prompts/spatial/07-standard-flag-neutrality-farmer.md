# Standard-flag-neutrality farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/07-standard-flag-neutrality-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the HUD fix removes the last run's central trust defect by deriving its badge from the session view (`realism_v1 · standard`, an observability badge, `Scored` or `Practice · unranked`, and `Ruleset not reported`) instead of hardcoding `Standard · scored`, but the rest of the Standard-comparability story is still missing: there is no ruleset or explicit-flag choice, no comparability receipt, no season fingerprint on the turn context, no NAV-versus-fingerprint panel, no Standard map note, and no ruleset evidence card, and the start screen still calls the run a "Standard scored run".

## What the prompt asks for

- Season setup's Rules card showing the resolved ruleset, map detail and zones as `resolved`, with an Advanced toggle for explicit Standard flags.
- A Comparability receipt with the season fingerprint, the flag set, a "matches default" stamp and a copy action; warn before Start and confirm after.
- Unknown-ruleset rejection that lists the valid rulesets, and Realism-only options disabled with a reason under Standard.
- A Standard map note ("zones and cells are not simulated here") and no zone overlay in a Standard season.
- A NAV comparability panel with NAV and fingerprint columns for two runs and the sentence "equal NAV does not prove an equal run".
- A Season report Ruleset evidence card with pass, fail or unavailable rows for resolution, hash neutrality, physics gating, system order and NAV comparability.
- An AI cockpit job view showing the resolved ruleset, the flags passed and the season fingerprint.
- Practice-safe experimentation where flags can change before Start and the receipt updates live.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Resolved ruleset visible where the player acts | partial | no | partial | `farm-summary.tsx:39-47` shows `realism_v1 · difficulty`; `PlayScreen.tsx:450-467` has autonomy, day, cash and NAV but no ruleset; `AIScreen.tsx:614-626,678-688` expose observability and difficulty inputs, and `RunDetail.tsx:261-262` shows the manifest ruleset |
| Resolved spatial settings (cell size, zones, grid) | no | no | no | `run-config.ts:90-92` resolves `cellM: 1`, zones on and grid on; `redact.ts:39` allow-lists `spatialCellM` but no view reads it |
| Choose explicit Standard flags | no | no | no | `CreateSessionRequestSchema` has no ruleset or spatial field (`protocol.ts:537-551`); `GameScreen.tsx:449-455` sends only mode, farmer, seed, days and blind seed |
| Unknown ruleset rejected with valid choices | no | no | no | The only `RulesetId` is `realism_v1` (`advanced-systems-state.ts:18`); the guard at `invariants-advanced-systems.ts:413` is unreachable from the UI because no ruleset input exists |
| Explicit flags resolve identically to the default | no | no | no | `resolveRunConfig` always returns `rulesetId: 'realism_v1'` (`run-config.ts:210-241`); no surface shows the resolution |
| Season fingerprint visible or comparable | no | no | partial | `SessionView` has no fingerprint (`protocol.ts:572-604`); `stateHash` appears only in the manifest (`RunDetail.tsx:276`) and replay frames (`RunDetail.tsx:339`) |
| Hash-neutrality evidence (flag set versus fingerprint) | no | no | no | Nothing relates a flag set to a fingerprint; `CompareView` carries only headers, `sameSeed` and the series (`protocol.ts:355-360`) |
| Physics neutrality / Standard gating shown | no | no | no | `SPATIAL_DEFAULTS` always enables zones and grid (`run-config.ts:90-92`); no gating or raster count is displayed anywhere |
| Standard tick order observable | no | no | no | The order is fixed in `tick.ts:33` and asserted in `tick.ts:127`, but no surface reports it |
| NAV and fingerprint shown as two facts | no | no | partial | `CompareScreen.tsx:124-134` titles the card "NAV by day" and only notes seed commitment; the chart plots NAV and cash (`CompareScreen.tsx:153-184`); the only hash beside NAV is replay state (`protocol.ts:203-210`) |
| Ruleset evidence card per guarantee | no | no | partial | `SeasonRecap` has summary, money, score, decisions and next sections only (`season-recap.tsx:100-152`); `EvidenceCard` shows artifact gates (manifest, archive, ranking, outcome, provenance) from `validity-summary.ts:141-147`, not ruleset guarantees |
| Standard map note / no zone overlay | no | no | no | `FarmBoard` draws fields, herds and buildings (`farm-board.tsx:124-151`) with no zone layer and no ruleset note |
| Comparability receipt with a match stamp | no | no | no | No component renders a flag set or stamp; the start form is name, farmer, horizon, seed, blind seed and Start (`GameScreen.tsx:639-699`) |
| Scored/practice label honest | yes | yes | partial | HUD derives it from `session.practice` (`farm-summary.tsx:54-56`); `PlayScreen.tsx:400` offers practice; Guided Farm's start form has no practice toggle (`GameScreen.tsx:639-699`) |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement; no = nothing in that mode. The AI cockpit column includes the run, compare and replay evidence views it links to.

## Gaps

- `GameScreen.tsx:636` still prints "Standard scored run, exact round parity" as static copy while the HUD beside it now says `realism_v1 · standard`; the two labels disagree about what the run is.
- The HUD prints raw engine ids (`realism_v1`, `obs noisy`) with no plain-language label, tooltip or glossary entry; the spatial settings are absent from it entirely (`farm-summary.tsx:39-56`).
- Guided Farm's start form has no Rules card, no resolved-config read, no advanced flags and no comparability receipt (`GameScreen.tsx:639-699`).
- No season fingerprint reaches the player: `SessionView` (`protocol.ts:572-604`) and `FinanceView` (`protocol.ts:633-638`) omit it, so it exists only as `RunManifestView.stateHash` (`protocol.ts:158`) and in the replay views.
- `CompareScreen.tsx` compares NAV and cash by day and notes seed commitment, but has no fingerprint column, no ruleset column and no "equal NAV does not prove an equal run" caption (`CompareScreen.tsx:124-184`).
- The season recap has no Ruleset evidence section (`season-recap.tsx:100-152`), and the existing `EvidenceCard` is only rendered on `RunDetail.tsx:571`.
- `FarmBoard` has no zone or grid layer and no Standard note (`farm-board.tsx:124-151`).
- The glossary defines NAV (`glossary.ts:223-228`) but has no entry for ruleset, fingerprint, comparability or difficulty.
- `records.ts:20,26` skips `notices` and `runConfig`, so ruleset or gating notices cannot reach the journal; the observation does carry notices (`observability.ts:264`) but `TurnContext` has no notices field (`protocol.ts:1211-1239`).

## Proposed UX

- **Rules card (season setup):** a card titled "How this season runs" above Start. Rows: `Ruleset: Realism` (the only ruleset), `Difficulty: Standard`, `Map detail: 1 m cells`, `Zones: on`, `Grid: on`, `Observability: Full`, each with a check and the word `resolved`. A muted line: "These are the physics settings for the season." When a second ruleset exists, the card becomes two radio cards, Standard and Realism, with plain descriptions.
- **Advanced disclosure:** "Advanced: explicit flags" lists each setting with its source (`default` or `explicit`) and a "Compare with default" button. Under Standard, a Realism-only flag is disabled with "This option only applies to Realism seasons"; toggling updates the resolved list live.
- **Comparability receipt:** after compare, a card with the fingerprint in four groups of four, the flag count, and a stamp - seal icon plus `Same as default` in green, or `Differs` in amber with both fingerprints stacked. A `Copy receipt` button copies plain text.
- **HUD badge:** replace the raw id with `Realism · Standard difficulty` and keep the engine id in a title/tooltip; spell out `Observability: Noisy` instead of `obs noisy`. The `Ruleset not reported` fallback stays and should read "Ruleset not reported by this session".
- **Map note:** above the map, "This season simulates zones and 1 m cells; the map is a field-level sketch" or, when no spatial data is published, "Whole-field view only - per-cell detail is unavailable this season".
- **NAV comparability panel (Compare):** beside the NAV chart, per-run columns for NAV today, fingerprint prefix and ruleset, with the caption "Equal NAV does not prove an equal run. Same fingerprint and same ruleset do." Highlight the fingerprint row on mismatch, never the NAV row.
- **Season report evidence card:** a "Ruleset evidence" section in the recap with Resolution, Hash neutrality, Physics gating, System order and NAV comparability, each `pass`, `fail` or `unavailable`, a one-line detail and a link to the receipt.
- **Primary flow:** Start farm -> Rules card shows `Realism` resolved -> optionally open Advanced and toggle explicit flags -> "Compare with default" stamps `Same as default` -> Start farming -> HUD reads `Realism · Standard` -> play -> recap shows the evidence card.

## Data and server needs

- `SessionView` already carries `rulesetId`, `difficulty` and `observability` from the run config (`protocol.ts:598-601`, `manager.ts:556-559,587-589`), projected onto `TurnContext.session` at `observation.ts:1189`; the HUD change only consumes existing data.
- Add a fingerprint to the turn context beside NAV: either `SessionView.fingerprint` or `FinanceView.fingerprint` (`protocol.ts:633-638`), sourced from the engine's state hash - today `RunManifestView.stateHash` (`protocol.ts:158`) - and never recomputed in the UI.
- Add a `ruleset` block to `SessionView` or `TurnContext`: `{ spatial: { cellM, zonesEnabled, gridEnabled }, flags: { key, value, source }[], defaultsMatch }` sourced from `runConfig`; `redact.ts:34-39` already allow-lists `rulesetId`, `difficulty`, `observability` and `spatialCellM`.
- Extend `CompareView` (`protocol.ts:355-360`) with `leftFingerprint`, `rightFingerprint`, `leftRuleset`, `rightRuleset` and `sameRuleset`.
- Add a season-report evidence projection with rows `{ id, label, status: 'pass'|'fail'|'unavailable', detail, evidenceRef }`; if no route is added, compose them from the manifest, the validity summary (`validity-summary.ts:138-152`) and the score.
- Publish notices on `TurnContext` (they exist in the observation at `observability.ts:264` but `protocol.ts:1211-1239` omits them) so gating and downgrade notices can be shown; `records.ts:20` currently skips them.
- No seed-bearing data is exposed; the fingerprint is a state hash and the manifest already publishes it (`redact.ts:96,108`).

## Accessibility

- Ruleset options are radio cards with plain descriptions and a visible selected state, never a dropdown of internal ids; the HUD badge keeps a text label in addition to any colour.
- The fingerprint is copyable, grouped in fours, and always paired with the word `same` or `differs`, not colour alone; a prefix is enough for comparison.
- The receipt stamp pairs an icon with a word, and the amber difference state also uses a dashed border and a second fingerprint line.
- `obs full` and `realism_v1` are jargon for a screen-reader user too; the badge needs an `aria-label` such as "Ruleset Realism, difficulty Standard, observability full".
- Reduced motion swaps the seal stamp for a static stamp; sound is opt-in and never carries meaning.
- Keyboard path: Rules card -> Advanced toggle -> Compare -> receipt -> Copy -> Start; the copy button announces "Receipt copied" through `aria-live`.

## Player mental model and learnability

- **Prerequisites:** the student knows a season has physics settings and that a fingerprint identifies a run; the glossary currently explains NAV but not ruleset or fingerprint (`glossary.ts:223-228`).
- **Likely misconception:** "`realism_v1 · standard` names two rulesets" - it is one ruleset plus a difficulty tier; the Rules card must say "Realism is the ruleset; Standard is the difficulty" and correct "turning on every option adds realism".
- **First success:** today the only success is reading the honest HUD badge; the intended one - toggling explicit flags and seeing the receipt stamp `Same as default` - has no surface.
- **Teaching order:** rules card, resolved values, advanced flags, receipt, map note, NAV comparison.
- **Safe practice:** `PlayScreen.tsx:400` offers a practice session, but Guided Farm's start form does not (`GameScreen.tsx:639-699`); the prompt's student has no practice season where flags can change before Start.

## Usability risks

- **The player reads "standard" as a ruleset** - prevention: label it "Standard difficulty" and show the ruleset separately; recovery: a glossary entry for ruleset versus difficulty.
- **Equal NAV is read as equal runs** - prevention: always show the fingerprint column beside NAV (`CompareScreen.tsx:124-134` has none); recovery: a `Mark for review` action that files both values.
- **Trust risk: the start copy says "Standard scored run" while the HUD says `realism_v1`** (`GameScreen.tsx:636` versus `farm-summary.tsx:39-47`) - prevention: derive both from the session view; recovery: one source of truth and a visible "ruleset not reported" state.
- **A mistyped ruleset id** - prevention: there is no free-text ruleset input today; if one is added it must be a select; recovery: the inline error lists the valid choices.

## Emotional experience and pacing

- **Before:** uncertainty about hidden settings and whether two seasons are comparable.
- **During:** the HUD now settles "which ruleset am I in?" at a glance - a small, honest relief.
- **After:** still no proof that two Standard runs are the same run; the comparability doubt survives the badge fix.
- **Peak and ending:** the honest badge is the peak today; the ending is a season recap with no evidence card (`season-recap.tsx:100-152`), so there is no closure. The receipt stamping `Same as default` should become the peak once it exists.

## Juice and feedback moments

- **Ruleset badge resolves** (level 1): the badge text swaps with a 120 ms fade when the session view settles; reduced motion: instant swap; sound: none.
- **Receipt matches** (level 2): a seal stamps `Same as default` once; reduced motion: static seal; sound: one soft tone, opt-in.
- **Receipt differs** (level 2): the seal splits amber and both fingerprints stay on screen; reduced motion: static; sound: a low note, opt-in.
- **HUD observability badge** stays level 0-1: it is an instrument label, not a celebration; no animation beyond a text change.

## Open questions

- Should the HUD show the raw engine id (`realism_v1`) or a human label, and who owns the translation when a second ruleset ships?
- Will "standard" difficulty be mistaken for a "Standard" ruleset - should the word be retired from the HUD and reserved for the ruleset?
- Should the season fingerprint be a first-class `SessionView` field beside NAV, or stay in the run manifest where it is today?
- Should explicit flags be visible to students at all, or only to instructors?
- When NAV matches but the fingerprint differs, what should a student do next, and who reviews the run?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The HUD ruleset badge is derived from the resolved config, never hardcoded (met at `farm-summary.tsx:39-56`).
- [ ] The start-screen copy no longer claims "Standard" independently of the resolved ruleset (`GameScreen.tsx:636`).
- [ ] The Rules card shows the resolved ruleset, difficulty, detail and zones before Start, each marked resolved.
- [ ] Explicit flags resolve to the same settings as the implicit default, shown before Start with a match stamp.
- [ ] The season fingerprint is identical with and without explicit flags, and both are shown when they differ.
- [ ] No zone or cell overlay appears in a Standard season, and the reason is visible.
- [ ] A Realism-only option is disabled with a reason, not silently ignored.
- [ ] Equal NAV with different fingerprints is shown as two distinct facts.
- [ ] An unknown ruleset is rejected with the valid choices.
- [ ] The evidence card rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- Only one ruleset exists (`RulesetId = 'realism_v1'`, `advanced-systems-state.ts:18`); adding a Standard ruleset, its parsing, spatial resolution, system order and hashing is engine-owned.
- The physics definitions behind zones and cells are engine-owned; the UI only displays the resolved configuration (`run-config.ts:90-129`).
- The fingerprint function is engine-owned and is never recomputed by the UI.
- Difficulty tiers and observability semantics come from the run-modes catalog (`run-config.ts:215-229`); the UI displays them, it does not define them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `GameScreen.tsx:636` still prints "Standard scored run, exact round parity" as static copy while the HUD beside it now says `realism_v1 · standard`; the two labels disagree about what the run is.
  - The HUD prints raw engine ids (`realism_v1`, `obs noisy`) with no plain-language label, tooltip or glossary entry; the spatial settings are absent from it entirely (`farm-summary.tsx:39-56`).
  - Guided Farm's start form has no Rules card, no resolved-config read, no advanced flags and no comparability receipt (`GameScreen.tsx:639-699`).
  - No season fingerprint reaches the player: `SessionView` (`protocol.ts:572-604`) and `FinanceView` (`protocol.ts:633-638`) omit it, so it exists only as `RunManifestView.stateHash` (`protocol.ts:158`) and in the replay views.
  - `CompareScreen.tsx` compares NAV and cash by day and notes seed commitment, but has no fingerprint column, no ruleset column and no "equal NAV does not prove an equal run" caption (`CompareScreen.tsx:124-184`).
  - The season recap has no Ruleset evidence section (`season-recap.tsx:100-152`), and the existing `EvidenceCard` is only rendered on `RunDetail.tsx:571`.
  - `FarmBoard` has no zone or grid layer and no Standard note (`farm-board.tsx:124-151`).
  - The glossary defines NAV (`glossary.ts:223-228`) but has no entry for ruleset, fingerprint, comparability or difficulty.
  - `records.ts:20,26` skips `notices` and `runConfig`, so ruleset or gating notices cannot reach the journal; the observation does carry notices (`observability.ts:264`) but `TurnContext` has no notices field (`protocol.ts:1211-1239`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the HUD now prints the resolved ruleset id or 'Ruleset not reported' with difficulty (`farm-summary.tsx:138-144`), but `GameScreen.tsx:709` still carries the static 'Standard scored run' copy; no season fingerprint was found in the session view.
