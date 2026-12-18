# Cold-wet newborn - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/24-cold-wet-newborn-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, but only at a headline level. The Litter panel shows newborn head count, a dry/stale bedding state, a cold-wet risk flag, a heat-danger flag and a condition score (`src/_astro/src/components/game/animals-desk.tsx:1388-1429`), with an honest not-published state when none of those readings exist (`:1416-1420`). The notable new finding is a reusable analogue in the wrong domain: `nursery-card.tsx` is a *plant transplant* card, yet it already implements a night-cold establishment gauge and a warm-window "night pass" (`src/_astro/src/components/game/nursery-card.tsx:16-22,163-192,216-249`) — exactly the pattern the animal cohort prompt wants. There is no Young stock tab, cohort list, night pass, brooder coverage, creep-zone access or mortality ledger, and no screen where a bedding task changes a risk state. Brooder and creep concepts exist only as plain-language codes (`src/_astro/src/game/language.ts:461-463,518-520`) and a chore option (`src/_astro/src/game/action-fields.ts:297`).

## What the prompt asks for

- Cold and wet forecast beside each newborn cohort's shelter, bedding and protection.
- Cold-wet assessment, risk flags and protection coverage, with unavailable assessments stated rather than guessed.
- One bedding state everywhere, changed only by a recorded task, with a visible before → after.
- Brooder coverage and creep-zone access with their real effect, or "no effect recorded" when the engine does not apply them.
- Neonatal losses attributed to exposure and to the protection that was or was not in place.
- A recap showing which nights cost most and what protection would have changed.
- Barn desk with Young stock tab, cohort list, Night pass, Bedding, Brooder, Creep zone and Mortality ledger cards.
- Task dialogs preselecting the cohort by age and head count, with brooder and reachable-creep pickers and a bounded bedding stepper.
- In-dialog receipts with cohort, task, protection before → after and cost, separate from the Night pass.
- Warnings for an unprotected cold-wet night, wet bedding older than a day and a falling condition.
- Keyboard path, words plus icons for bedding/exposure, C/mm/percent/head-count units, 360 px, 44 px targets and axe-clean.
- Brief Manual forms and AI-cockpit views with assessment calls, risk/mortality deltas and rejected codes.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a generic row, gauge or code; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Newborn cohort exposure | partial | partial | partial | `animals-desk.tsx:1391-1392` `Newborns {n}`; `:1401-1403` `Cold-wet risk: yes`; no per-cohort rows. |
| Cold-wet assessment with risk flags | partial | partial | partial | `animals-desk.tsx:1394-1403`; `language.ts:487` "Cold and wet conditions raise stress. Check shelter and bedding."; no assessment detail. |
| Bedding state consistent across cards | partial | no | no | `animals-desk.tsx:1394-1399` dry/stale; `:2263-2267` `Bedding {n}d` (>7 destructive) — two representations, no single state or change task. |
| Bedding task changes risk | no | no | no | No bedding task with a risk delta on the animal surface. |
| Brooder coverage | no | partial | partial | Codes `language.ts:461-463`; action option `action-fields.ts:297`; no coverage percentage. |
| Creep-zone access / no-effect note | no | partial | partial | Codes `language.ts:518-520`; no access state or "no effect recorded" card. |
| Night pass resolution | no | no | no | `nursery-card.tsx:216-249` is a plant warm-window pass, not an animal night pass. |
| Mortality ledger with attribution | no | no | no | Mortality appears as prose (`src/_astro/src/game/season-recap.ts:591`; `animals-desk.tsx:1590,2551`), no ledger. |
| Cohort picker by age/head | no | no | no | No cohort entity in the client view; `HerdView` has no newborn fields (`protocol.ts:3935-3967`). |
| In-dialog receipt with before → after | no | no | no | Generic `Tool receipt` (`game-ui.tsx:489-490,543-568`); no husbandry-specific receipt. |
| Empty / not-published state | yes | partial | partial | `animals-desk.tsx:1416-1420` "Not published - this herd publishes no newborn, bedding or condition reading."; `:1424-1427` four-slot ration. |
| Chore entry for brooder / mortality | partial | partial | no | `action-catalog.ts:1027-1035` "check a brooder or pick up mortality"; `animals-desk.tsx:1733-1746` chore list with raw "Next step: {enablingTool}". |
| Glossary first-use terms | partial | n/a | n/a | `glossary.ts:182-187` Colostrum, `:281` cull; no cohort, brooder or creep-zone term. |
| 360 px / 44 px / reduced motion | partial | n/a | n/a | `<section aria-label="Litter">` `animals-desk.tsx:1414`; tabular `:754`; buttons 24–36 px (`button.tsx:21-31`); `global.css:216-236`. |
| Season recap newborn panel | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` weather only; no newborn losses by night. |

## Gaps

- **A herd row, not a cohort list.** `animals-desk.tsx:1388-1429` shows one set of newborn flags per herd. There are no cohorts with age, head count, condition, bedding state, brooder coverage and creep access, so the player cannot tell which group is at risk.
- **Two bedding representations.** The Litter panel reads dry/stale (`animals-desk.tsx:1394-1399`) while the Care Due card reads `Bedding {n}d` with a destructive tone above 7 days (`:2263-2267`). Neither changes through a recorded task, and nothing guarantees they agree — exactly the consistency failure the prompt asks to prevent.
- **No night pass.** The only "night pass"-like component is `nursery-card.tsx:216-249`, and it is for plant transplants. Animal nights resolve off-screen with no risk flags, protection coverage or per-cohort loss sentence.
- **Brooder and creep are codes, not controls.** `language.ts:461-463,518-520` and `action-fields.ts:297` mention them, but there is no coverage percentage, no reachable-zone picker and no "no effect recorded for this cohort" state.
- **No mortality attribution.** Losses appear in generic prose (`season-recap.ts:591`; `animals-desk.tsx:1590,2551`), never with night, cohort, exposure and protection in place.
- **No receipt and no task preview.** `game-ui.tsx:489-490` prints a generic tool receipt with raw call name/code; nothing previews cohort, cost and expected risk change before commit.
- **Raw enabling tools and ids.** `animals-desk.tsx:1733-1746` prints "Next step: {enablingTool}"; `:1985` prints herd ids.
- **No alerts with numbers.** `language.ts:487` is a generic cold-wet string; there is no warning naming a cohort, wet-bedding age or falling condition with an enabling action.
- **Accessibility.** The Litter section has an aria label (`:1414`) but no tabular cohort table, no described loss numbers and no 44 px targets.

## Proposed UX

- **Add a Young stock tab to the existing Animals desk**, reusing `WorkspaceTabs` (`src/_astro/src/components/common/workspace-tabs.tsx:15-90`) — no new desk. A cohort list with one row per group: age in days, head count, body condition, bedding state (one canonical state everywhere), brooder coverage, creep access and an exposure badge on the most at-risk row.
- **Reuse the plant night-pass pattern for animals.** `nursery-card.tsx:163-192,216-249` already shows a cold gauge and a warm-window pass; adapt that shape into a Night pass card with the night's low °C, rain mm, wind and one plain sentence per cohort: `Dry bedding, brooder covered, no loss` or `Wet bedding, no brooder, 2 lost`. The Night pass stays the separate settled record.
- **Bedding card with one source.** A single dry/damp/wet state per cohort with the day it changed; a bedding task is the only way to change it, and the same state appears on the cohort row, the bedding card and the Night pass.
- **Brooder and creep cards.** Coverage as a percentage of the cohort with the brooder's condition and an assessed protection in words; creep access with `no effect recorded for this cohort` when the engine reports none, never a promised shelter.
- **Task dialogs.** Preselect the cohort and show it as `Cohort 3 · 9 days · 24 head`; list only available brooders and reachable creep zones; use a bounded bedding stepper with its unit. Before Review show `Current bedding wet → dry · coverage 40% → 100% · cost $X (estimate)`.
- **In-dialog receipts.** Bedding, brooder and creep tasks end on the existing receipt stage (`action-dialog.tsx:1043-1108`) with cohort, task, protection before → after and cost, plus "Do another cohort" / "Done"; the Night pass remains separate.
- **Mortality ledger and recap.** A ledger with night, cohort, losses, cause line and protection in place; the recap groups losses by cause and shows which nights cost most.
- **Primary flow:** Barn desk → Young stock tab → exposure badge → bedding/brooder/creep task → receipt → Night pass → mortality ledger → recap.

## Data and server needs

- Project a typed newborn cohort block: `cohortId`, `ageDays`, `head`, `condition`, `beddingState`, `beddingChangedDay`, `brooderCoveragePct`, `creepAccess`, `exposureBadge`, `basis`. `HerdView` types none of these and relies on the index signature (`protocol.ts:3966`); `herdWorkDeskView()` publishes no newborn fields (`observation.ts:2648-2662`).
- Project a night-pass record per night with low °C, rain mm, wind and per-cohort risk flags, protection counted and losses with an attribution cause.
- Project an explicit `noEffectRecorded` reason for creep zones and an "not assessed" state for brooder coverage, distinct from 100 %; keep unavailable values distinct from zero (`game-ui.tsx:228-268`).
- Add a bedding-task quote and receipt through `previewDetails` (`preview-details.ts:20-64`, caps at `:4-8`) with unit-bearing quantity and cost.
- Add a mortality decision/record with cause and protection so the recap can compare; keep inside the 14-field cap (`records.ts:167,216-232`) or a typed view.
- Translate `enablingTool` strings into words at the projection boundary; keep raw codes in technical detail only.
- Redaction: cohort and mortality data are sensitive session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45` and use neutral, non-shaming copy.

## Accessibility

- Keyboard path: Young stock tab → cohort → bedding/brooder/creep card → confirm, with `useFocusTrap` (`use-focus-trap.ts:7-59`) restoring focus to the cohort row. Add an unconditional Escape close (`action-dialog.tsx:262-271` handles only dirty forms).
- Bedding state and exposure use words and icons as well as colour; losses are always written as numbers with head counts.
- Temperatures use C, rain mm, coverage % and losses in head, with tabular figures (`animals-desk.tsx:754` is an example); estimates are labelled.
- Reduced motion: the Night pass resolves as a static card with no animal distress animation; `global.css:216-236` disables keyframe classes.
- Plain copy: explain cohort and creep zone on first use; add glossary entries (`glossary.ts` has neither).
- 360 px: the Young stock tab, cohort rows and task dialogs fit one column with no horizontal overflow, and cohort action buttons are ≥44 px (current buttons 24–36 px, `button.tsx:21-31`).
- Axe: not run in this static pass. Check labelled pickers, the exposure badge's accessible name (word plus reason), bedding state as text plus icon and focus return.

## Player mental model and learnability

- **Prerequisites:** newborns are fragile; wet and cold are dangerous; shelters help only if they are effective.
- **Likely misconception:** any shelter counts. The Night pass shows assessed coverage and the creep card reports when a zone has no recorded effect.
- **First success:** getting a cohort through a cold-wet night with dry bedding and full brooder coverage and no loss.
- **Teaching order:** exposure → bedding → brooder → creep zone → night pass → mortality ledger → recap.
- **Safe practice:** Practice mode; a task can be previewed and the first cold night is mild.

## Usability risks

- **Bedding status contradicts itself between cards** - prevention: one canonical state shown everywhere with its source (today `animals-desk.tsx:1394-1399` and `:2263-2267` differ); recovery: the journal keeps the last change.
- **A protection assumed to work** - prevention: show assessed coverage and `no effect recorded` when the engine reports none; recovery: the ledger compares protected and unprotected nights.
- **Losses read as bad luck** - prevention: each loss row names exposure and protection; recovery: the recap groups losses by cause.
- **Trust risk — coverage and risk percentages look exact** - prevention: label them assessments with inputs and state unavailable assessments (`language.ts:461-463,518-520` are only codes); recovery: the Night pass reports what was actually counted.
- **A bedding task disabled with no visible reason** - prevention: a cohort whose bedding is already dry stays listed with the last change day and reason; recovery: the card offers the next due cohort.
- **Missing brooder coverage read as full protection** - prevention: `not assessed` renders distinctly from 100 %; recovery: the Night pass states the protection actually counted.

## Emotional experience and pacing

- **Before:** a quiet worry as the forecast turns wet and cold.
- **During:** care and urgency while checking cohorts and placing protection.
- **After:** relief when the night passes clean, or a heavy but fair accounting when it does not.
- **Peak and ending:** the Night pass resolving is the peak; the ledger's attribution is the ending. Remove helplessness — every loss has a named cause and a next action.

## Juice and feedback moments

- **Cold-wet chip appears** (level 1): the weather strip shows the chip with the night's low and rain; reduced motion: static chip; sound: none.
- **Night pass resolves** (level 2): cohort rows settle their risk flags and the loss count appears with a short hush; reduced motion: final rows; sound: low barn ambience, opt-in.
- **Cohort survives protected** (level 3, earned): the exposure badge clears and the brooder coverage stamp lands; reduced motion: final stamps; sound: soft contented animal sound, opt-in.
- **Bedding task refused** (level 1): the row stays with its last change day and reason; reduced motion: unchanged; sound: none.

## Open questions

- Is a per-cohort card or a per-night list the better primary view for a student?
- Should the creep-zone card ever be hidden until the engine can record its effect?
- How much animal distress should the copy imply without being upsetting for students?
- Can the plant nursery's night-pass pattern be reused without confusing plant and animal domains?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name, an enabling tool string or a cohort id.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable; the Night pass remains a separate settled record.
- [ ] Each cohort shows exposure, bedding state, brooder coverage and creep access before a task.
- [ ] Bedding status is identical on every card and changes only through a recorded task.
- [ ] A cold-wet night resolves with risk flags, protection counted and losses attributed.
- [ ] A creep zone with no recorded effect says so instead of promising shelter.
- [ ] The mortality ledger and recap explain each loss by exposure and protection.
- [ ] An unavailable assessment reads `not assessed`, distinct from 100 %; a cohort with already-dry bedding is a disabled row with its reason.
- [ ] Task dialogs preselect the cohort, list only available brooders and reachable creep zones, and use a bounded unit-labelled bedding stepper.
- [ ] At 360 px the Young stock tab has no horizontal overflow, rows are 44 px, axe is serious/critical clean, and bedding state is text plus icon.
- [ ] A test names the behaviour: bedding state is identical on every card and changes only through a recorded task.

## Core dependencies (out of scope)

- The cold-wet newborn, brooder and creep-zone assessments, herd discipline, body condition and the nightly livestock tick are engine systems; the UI displays their output.
- Mortality, health and welfare settlement remain engine authority.
- The bedding-dry window and creep-zone effectiveness for tracked cohorts are engine wiring concerns; the UI reports their state honestly.
- Any assessment the engine does not publish keeps an honest unavailable state rather than a UI estimate.
