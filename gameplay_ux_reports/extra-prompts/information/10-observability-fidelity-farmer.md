# Observability-fidelity farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/10-observability-fidelity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the observability level is a real, deterministic view-only transform applied to agent observations, and the AI cockpit can pick it per run, but Guided Farm has no view-detail control, no before/after comparison, no payload viewer and no mismatch path, and nothing tells the player the setting changes what they see rather than what is true.

## What the prompt asks for

- A fidelity control lets the player pick a detail level for the view.
- A short note says "this changes what you see, not what is true".
- After a change, the farm summary, tool results and cash are verifiably identical.
- A leak - a detail level that changes a payload, alert or settled value - is flagged, not hidden.
- The player can return to the default view at any time.
- The feature stays quiet: a comfort setting, not a minigame.
- A three-stop selector (Concise, Standard, Detailed) with the current stop named in text.
- A "what changed" card listing view elements only, plus a pinned farm summary strip.
- A tool payload viewer labelled with tool and day, identical at every level.
- A mismatch banner with both values and a report button, and a receipt when a report is filed.
- Brief Manual and AI-cockpit equivalents, with the cockpit labelling which view the model saw.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Choose a detail level | no | no | partial | No control in `GameScreen.tsx`; only the cockpit run form has an observability select (`AIScreen.tsx:96,610-626`) |
| Explain "view only, farm unchanged" | no | no | no | The select has no helper text (`AIScreen.tsx:610-626`); Settings shows a bare read-only row (`SettingsScreen.tsx:82-85`) |
| Verify summary, tools and cash unchanged | no | no | no | Nothing captures a before/after snapshot; the `Hud` summary is static per turn (`farm-summary.tsx:34-96`) |
| Catch and flag a leak | no | no | no | No mismatch banner or report path exists anywhere in `src/_astro` |
| Revert to the default view | partial | no | partial | The cockpit select can be reset to "default" before starting (`AIScreen.tsx:610-626`); no post-run revert |
| Quiet comfort setting | partial | no | partial | A read-only Settings row is the only Guided-facing trace (`SettingsScreen.tsx:82-85`) |
| Manual fidelity select | no | no | no | `PlayScreen.tsx` has no observability control; only practice (`:400`) and mode |
| Payload viewer per call | no | partial | no | Inbox raw detail exists (`journal-panel.tsx:281-345`); no labelled tool/day viewer that is level-independent |
| What changed card | no | no | no | No component lists view-only changes |
| Cockpit labels the model's view | no | no | partial | `RunDetail.tsx:264-271` shows the manifest `observabilityLevel` as a row, not beside the prompt or payloads |
| Mismatch receipt in journal | no | no | no | No report action or journal receipt |

Legend: yes = the surface fully supports it; partial = some support or only in one mode; no = absent. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The engine contract is strong: `observability.ts:1-8` documents a deterministic, read-only, seed-addressed transform that never includes or mutates farm state; `applyObservability` returns the input unchanged at `full` (`observability.ts:168-173`), and `applyAgentObservability` (`observability.ts:342-366`) is used only on agent-facing data (`dispatcher-transcript.ts:60-99`, `dispatcher.ts:244-247`).
- The player never sees that contract. The only control is an unexplained dropdown on the AI run form (`AIScreen.tsx:610-626`), and the only Guided trace is a read-only label row (`SettingsScreen.tsx:82-85`).
- There is no comparison surface. `Hud` already renders fields, cash, debt, NAV and weather in a fixed order (`farm-summary.tsx:34-96`), so a pinned before/after strip is a small frontend addition, but nothing captures the "before".
- The manifest records the level (`run-manifest.ts:25,44-45,67`; `RunDetail.tsx:264-271`), but the level is not shown on the run timeline or beside a tool result, so a reviewer cannot tell which view produced a given observation.
- Difficulty tiers silently set the level - standard `full`, hard `noisy`, stress `delayed` (`difficulty.ts:49,60,72`) - and no screen explains that a harder tier changes the reporting, not the farm.
- `noisy` and `missing` inject notes such as "Alerts may be ambiguous" (`observability.ts:190-205`) into the observation, but the Guided shell has no slot to display them, so the honest explanation is lost.

## Proposed UX

- **Settings > View detail** in Guided Farm: a radio group with three stops - Concise, Standard, Detailed - each with a one-line preview ("Concise hides confidence bands and secondary units"). Below it, a fixed note: "This changes what you see, not what is true. Fields, cash and work orders stay identical."
- **Pinned farm summary strip** while the drawer is open: fields, cash, work orders and animals as a small table with a header row; the strip stays fixed as the level changes so the identical values are visible in place.
- **What changed card** after a switch: "Map labels now show units · confidence band hidden. Farm state unchanged." with a bold unchanged line, never a claim that a value moved.
- **Tool payload viewer**: from any result card, "View raw result" opens a labelled panel (tool name, day, level), showing the payload exactly as returned, with a footer "Identical at every detail level."
- **Mismatch banner**: if the view and the farm record disagree, a banner with an icon and words shows both values ("View says cash $12,400; farm record says $12,410"), plus "Report this". A report files a journal receipt with a reference id and leaves the view usable.
- **Primary flow:** open Settings -> read the note -> switch to Concise -> watch the map/cards re-render while the summary strip stays put -> open a payload -> switch back to Standard.
- **Empty state:** "No comparison yet. Change the detail level to see what does - and does not - move."
- **Cockpit:** the run detail shows "Model view: noisy" beside the prompt and the tool payloads, with a separate "Your view: Standard" label so the two are never conflated.

## Data and server needs

- `TurnContext` already carries `tools` with `available`/`prerequisite` (`protocol.ts:602-614`, `sessions/tools.ts:10-52`); add a `viewFidelity` field to `SessionView` or `TurnContext` so the shell can label the active level.
- The canonical farm summary is already in the turn context (`finance`, `fields`, `workOrders`, `herds`); a comparison needs no new engine data, only a captured snapshot per level.
- A mismatch report needs a small server route (or journal entry kind) that stores level, field, view value and canonical value; the manifest (`run-manifest.ts`) is the right audit neighbour.
- The cockpit needs the per-run level exposed on the run detail view (`run-manifest.ts:25` already persists it; `RunDetail.tsx:264-271` already reads it).
- The `observability.notes` array (`observability.ts:190-205`) should be projected into the player-facing notice area instead of being dropped.

## Accessibility

- The selector is a radio group with visible text labels and the current stop named in prose, not a slider alone.
- Detailed mode adds to the plain-language summary and never removes it; contrast holds at every level.
- The mismatch banner pairs an icon with words and is announced through a live region.
- The summary strip is a table with headers so a screen reader can compare rows; values keep units and tabular figures.
- Reduced motion: switching levels snaps, or cross-fades only when `prefers-reduced-motion` allows; the strip never animates.
- "Fidelity" is explained once in the glossary as "how much detail the view shows".

## Player mental model and learnability

- **Prerequisites:** the student knows a display setting should not change the game, and that a harder difficulty may reduce what is reported.
- **Likely misconception:** "More detail gives me an advantage." The card must say the opposite: the farm and tool results are identical.
- **First success:** switching to Concise and seeing the summary strip stay exactly the same.
- **Teaching order:** what the control does -> what changes -> what does not -> how to check -> how to revert.
- **Safe practice:** Manual mode's practice checkbox (`PlayScreen.tsx:400`) lets a student toggle freely; Guided Farm has no practice mode, so the same toggling must be safe in a scored run because it is view-only.

## Usability risks

- **The player assumes a detail level changes outcomes** - prevention: the view-only note and the pinned summary strip; recovery: the comparison shows identical state.
- **A hidden confidence band is mistaken for a missing value** - prevention: a note names the value as unchanged and where to see it; recovery: switch to Detailed.
- **A real leak is dismissed as a display quirk** - prevention: the mismatch banner is prominent and names the field; recovery: one report files it with the level and both values.
- **Trust risk: the model's view is mistaken for the player's** - prevention: separate labels for the run's fidelity and the reviewer's view; recovery: the run detail shows both.

## Emotional experience and pacing

- **Before:** mild curiosity about a settings knob, or unease that detail changes the game.
- **During:** the quiet satisfaction of a change exactly as big as promised.
- **After:** confidence - the farm feels stable under the glass.
- **Peak and ending:** the peak is the before/after strip proving nothing moved; the ending is a setting the player forgets because it is trustworthy. Remove the worry that changing the view could change the farm.

## Juice and feedback moments

- **Level changed** (level 1): the view settles with a small cross-fade; reduced motion: instant; sound: none.
- **Summary confirmed identical** (level 1): the "unchanged" row ticks once; reduced motion: static tick; sound: none.
- **Mismatch reported** (level 2): the banner stamps "reported" with a reference id; reduced motion: static stamp; sound: none.

## Open questions

- Should players ever control fidelity in a scored run, or is it an operator-only setting that Guided Farm merely explains?
- Does a "what changed" card reduce confusion, or is it noise for a comfort setting?
- How should a mismatch be reported without alarming a student who cannot fix it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Changing the detail level never changes cash, fields, work orders or tool results.
- [ ] The "what changed" card lists view changes only.
- [ ] A mismatch between the view and the farm record is surfaced, not hidden.
- [ ] The player can revert to the default view in one action.

## Core dependencies (out of scope)

- Fidelity transformation is engine-owned (`runner/observability.ts`) and applies to the prompt view; the UI reflects the level it is given and never applies its own perturbation.
- Canonical state, tool payloads and settlement are engine-owned; the UI compares and displays them but does not recompute them.
- Persisting the level and the mismatch report needs a small server route; the audit trail belongs beside the run manifest.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The engine contract is strong: `observability.ts:1-8` documents a deterministic, read-only, seed-addressed transform that never includes or mutates farm state; `applyObservability` returns the input unchanged at `full` (`observability.ts:168-173`), and `applyAgentObservability` (`observability.ts:342-366`) is used only on agent-facing data (`dispatcher-transcript.ts:60-99`, `dispatcher.ts:244-247`).
  - The player never sees that contract. The only control is an unexplained dropdown on the AI run form (`AIScreen.tsx:610-626`), and the only Guided trace is a read-only label row (`SettingsScreen.tsx:82-85`).
  - There is no comparison surface. `Hud` already renders fields, cash, debt, NAV and weather in a fixed order (`farm-summary.tsx:34-96`), so a pinned before/after strip is a small frontend addition, but nothing captures the "before".
  - The manifest records the level (`run-manifest.ts:25,44-45,67`; `RunDetail.tsx:264-271`), but the level is not shown on the run timeline or beside a tool result, so a reviewer cannot tell which view produced a given observation.
  - Difficulty tiers silently set the level - standard `full`, hard `noisy`, stress `delayed` (`difficulty.ts:49,60,72`) - and no screen explains that a harder tier changes the reporting, not the farm.
  - `noisy` and `missing` inject notes such as "Alerts may be ambiguous" (`observability.ts:190-205`) into the observation, but the Guided shell has no slot to display them, so the honest explanation is lost.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
