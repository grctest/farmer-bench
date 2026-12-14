# Perturbation-roundtrip farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a run can be started under a perturbation profile from the AI cockpit and the manifest records it, but there is no translation log, state comparison card, mismatch path or renamed-label toggle in Guided Farm, so the player never sees an alias resolved back to a canonical action.

## What the prompt asks for

- A perturbation profile renames the prompt view only, and it can be tried safely.
- Each renamed call shows the canonical tool and restored arguments it became.
- The same seed and calls produce the same canonical state under every profile.
- A silent mismatch is caught and the difference is shown.
- A renamed label never appears in farm state, work orders or alerts.
- The player learns what actions do regardless of their labels.
- A Practice Lab "renamed labels" toggle with a one-line explanation and example.
- A translation log table: alias, arrow, canonical tool, restored argument fields.
- A state comparison card: baseline, renamed, verdict columns for fields, orders and cash.
- A field status viewer noting that aliases are not stored in state.
- A mismatch banner with call id and report button; empty state; profile warnings.
- Progression from practice-only to replaying a day under each profile.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Try renamed labels safely | no | partial | partial | No Guided toggle; Manual has practice only (`PlayScreen.tsx:400`); the cockpit run form has a profile select (`AIScreen.tsx:628-650`) |
| See the translation | no | no | no | `translatePerturbedCall` exists (`perturbation.ts:180-205`); no UI shows an alias-to-canonical row |
| Keep state identical | partial | partial | partial | Engine contract only (`perturbation.ts:1-8`); `RunDetail.tsx:276` shows one state hash with nothing to compare it to |
| Catch a silent mismatch | no | no | no | No comparison or mismatch banner exists |
| Never leak the alias | partial | partial | partial | Redaction lists the profile as provenance (`redact.ts:27-43`); no viewer confirms the payload is canonical |
| Learn actions, not names | no | no | no | No surface pairs an alias with its action |
| Practice Lab toggle | no | no | no | There is no Practice Lab; Practice is a Manual checkbox (`PlayScreen.tsx:400`) |
| Translation log table | no | no | no | No component |
| State comparison card | no | no | partial | `CompareScreen.tsx:120-200` compares NAV/cash by day only |
| Field status viewer | no | partial | no | The field desk shows the canonical record; no alias note |
| Mismatch banner and report | no | no | no | No report path |
| Empty state and warnings | no | no | no | No surface |
| Replay a day under each profile | no | no | partial | Runs can be started with a seed and profile (`AIScreen.tsx:88-95,628-650`), but there is no replay grouping |

Legend: yes = the surface fully supports it; partial = some support or only in one mode; no = absent. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The only player-facing control is the cockpit's perturbation select (`AIScreen.tsx:97,253-262,305-316,628-650`); Guided Farm and Manual cannot choose a profile.
- The profile is visible only as a manifest row (`RunDetail.tsx:268-270`) and a read-only Settings row (`SettingsScreen.tsx:87-89`); the run header and timeline never mention it.
- The engine's translation is invisible: `perturbedToolName` appends a stable suffix (`perturbation.ts:111-119`), `canonicalToolName` strips it (`:121-135`), and `translatePerturbedCall` restores arguments, parameter order and area units (`:180-230`) - none of this is logged to a player-readable surface.
- There is no comparison of canonical state: `RunDetail.tsx:276` shows a single `stateHash`, and `CompareScreen` aligns NAV/cash series but has no fields, orders or cash row verdict.
- There is no mismatch report, no "profile not available for this run type" state, and no warning that a profile renames labels only.
- Alias leakage cannot be checked from the UI; the player must trust the redaction list rather than inspect a payload.

## Proposed UX

- **Practice Lab** entry in More Tools (Guided): a "Use renamed labels for this run" switch with the example "'inspect paddock' means 'get field status'". The switch is practice-only and greyed in a scored season with the reason named.
- **Translation log drawer**: one row per call - the renamed label, an arrow, the canonical tool, and the restored argument fields ("acres 12.4 -> ha 5.0"). The arrow resolves in place; no animation is required for meaning.
- **State comparison card** after the day: three columns - Baseline, Renamed, Verdict - with rows for fields, work orders and cash; each row says "same" or "differs" in words, and a "differs" row expands to the canonical record.
- **Field status viewer**: the canonical field record with a footer "Aliases are not stored in farm state."
- **Mismatch banner**: "This call was translated differently from the baseline" with the call id and "Report".
- **Primary flow:** toggle renamed labels -> play one day -> open the log -> inspect a translated call -> finish the day -> read the comparison -> rerun the same day under another profile.
- **Empty state:** "No renamed runs yet. Turn on renamed labels and play a day to build a comparison."
- **Warning on the toggle:** "This profile renames labels only; prices, rules and results are unchanged."

## Data and server needs

- The cockpit already sends `perturbation` on the job request (`protocol.ts:449-460,477,500`; `AIScreen.tsx:253-262`), and the profile is persisted in provenance (`run-provenance.ts:20-40,70`) and the manifest (`run-manifest.ts:26,46-47,111-112`).
- The translation log needs the pair (perturbed name, canonical name, restored args) recorded per call at the provider boundary (`perturbation.ts:180-205`), exposed as a bounded read on the run detail.
- The comparison card needs two canonical state summaries or hashes keyed by section (fields, work orders, cash) - `RunDetail.tsx:276` already exposes one state hash.
- A mismatch report needs a small route or journal entry kind storing call id, profile and both canonical values.
- Practice-only availability must be a server-side flag, reusing the `practice` session field (`protocol.ts:547`).

## Accessibility

- The translation log is a table with alias, canonical name and arguments as separate columns.
- "Same" and "differs" use words plus icons, never colour alone.
- The comparison card is readable row by row with a caption naming the seed.
- Reduced motion: the arrow between names does not animate; the row appears.
- The toggle is a labelled switch with its state in text.
- "Perturbation" is explained once in the glossary as "renaming the labels without changing the actions".

## Player mental model and learnability

- **Prerequisites:** a name is not the same as a behaviour, and a run can be replayed on the same seed.
- **Likely misconception:** "A renamed tool is a different tool." The log shows the same canonical action and the comparison shows the same state.
- **First success:** making one renamed call and seeing it translated back to a familiar action.
- **Teaching order:** what is renamed -> what is not -> how a call is translated -> how state is compared -> what a mismatch means.
- **Safe practice:** Manual mode's practice checkbox (`PlayScreen.tsx:400`); a Guided Practice Lab is proposed, since Guided has no practice path today.

## Usability risks

- **The player believes the renamed run is a different game** - prevention: the toggle explanation and the same-state comparison; recovery: the comparison opens row by row.
- **An alias is mistaken for a new unlock** - prevention: every alias is paired with its canonical name; recovery: the tool drawer lists canonical actions only.
- **A real mismatch is dismissed as cosmetic** - prevention: the banner names the call and the state field; recovery: one report files it with both runs.
- **Trust risk: the comparison says "same" without evidence** - prevention: the verdict expands to the compared rows; recovery: each row links to the canonical record.

## Emotional experience and pacing

- **Before:** playful curiosity, like reading a menu in another language.
- **During:** the small puzzle of matching an alias to a familiar action.
- **After:** confidence when the ledger matches; sharp, useful suspicion when it does not.
- **Peak and ending:** the peak is a renamed call resolving to the action you meant; the ending is a comparison card that closes the loop. Remove the fear that a label change quietly changed the farm.

## Juice and feedback moments

- **Alias translated** (level 1): the arrow resolves from the alias to the canonical name; reduced motion: both names appear; sound: none.
- **State comparison matches** (level 2): the verdict row stamps "same state"; reduced motion: static stamp; sound: one soft click, opt-in.
- **Mismatch found** (level 2): the banner marks the differing row; reduced motion: static mark; sound: none.

## Open questions

- Is renamed-label play fun for students, or purely a benchmark integrity tool?
- How much of the translation log should a player see before it becomes technical noise?
- Should the comparison show canonical hashes, or only human-readable rows?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every renamed call is logged with its canonical tool and restored arguments.
- [ ] The same seed and calls produce the same fields, orders and cash under every profile.
- [ ] A renamed label never appears in farm state, work orders or alerts.
- [ ] Any state difference between profiles is surfaced with the call and the field.

## Core dependencies (out of scope)

- The rename map, call translation and canonical state are engine-owned (`runner/perturbation.ts`); the UI displays the translation and never performs its own rename.
- State comparison reads canonical records; the UI diffs them but does not reconcile or repair them.
- Recording the per-call translation pairs and exposing a comparison endpoint is a server/runner change; the UI can only show what is recorded.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The only player-facing control is the cockpit's perturbation select (`AIScreen.tsx:97,253-262,305-316,628-650`); Guided Farm and Manual cannot choose a profile.
  - The profile is visible only as a manifest row (`RunDetail.tsx:268-270`) and a read-only Settings row (`SettingsScreen.tsx:87-89`); the run header and timeline never mention it.
  - The engine's translation is invisible: `perturbedToolName` appends a stable suffix (`perturbation.ts:111-119`), `canonicalToolName` strips it (`:121-135`), and `translatePerturbedCall` restores arguments, parameter order and area units (`:180-230`) - none of this is logged to a player-readable surface.
  - There is no comparison of canonical state: `RunDetail.tsx:276` shows a single `stateHash`, and `CompareScreen` aligns NAV/cash series but has no fields, orders or cash row verdict.
  - There is no mismatch report, no "profile not available for this run type" state, and no warning that a profile renames labels only.
  - Alias leakage cannot be checked from the UI; the player must trust the redaction list rather than inspect a payload.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
