# Cold-wet-newborn - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/24-cold-wet-newborn-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine assesses cold-wet newborn exposure from shelter, bedding, temperature and rain, scores brooder temperature and creep warmth, publishes `newbornHead`, `beddingDry` and a `coldWetRisk` boolean on the herd, and raises a high-severity newborn alert, but the dashboard has no Young stock tab, cohort list, Night pass, brooder or creep card, or mortality ledger; brooder and creep state are not observed at all.

## What the prompt asks for

- See exposure: cold and wet forecast beside each newborn cohort's shelter, bedding and protection.
- Assess honestly: the cold-wet assessment, risk flags and protection coverage, with unavailable assessments stated rather than guessed.
- Keep bedding dry: one bedding state across every card, and a bedding task that visibly changes the risk state.
- Place protection: brooder coverage and creep-zone access with their real effect on losses, or an honest "no effect recorded".
- Settle mortality: neonatal losses attributed to exposure and to the protection that was or was not in place.
- Learn the trade: a recap of which nights cost the most and what protection would have changed.
- A cohort list, Night pass card, Bedding card, Brooder card, Creep zone card, Mortality ledger, Weather cold-wet chip and a recap newborn panel.
- Warnings for an unprotected cohort on a cold-wet night, wet bedding older than a day, and a falling condition.
- Never hide losses, the protection actually counted, or that a protection had no recorded effect.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cohort list: age, head, condition, bedding, brooder, creep | no | no | no | The herd page has Home/Feed/Health/Breeding/Sell/History tabs only (`src/_astro/src/components/game/animals-desk.tsx:517-548`); the observation carries `newbornHead` as one count per herd (`src/farmbench/engine/observe-views.ts:3621`; `src/farmbench/engine/observe.ts:1283-1285`), and no cohort rows exist |
| Cold-wet exposure with shelter, bedding, protection | partial | partial | no | `coldWetRisk` is a boolean derived from shelter, bedding, `tMinC` and rain (`src/farmbench/engine/observe-views.ts:3597-3627`; `src/farmbench/engine/livestock-ration.ts:1273-1330`); the dashboard shows nothing of it - `herdsOf()` reads only four hints (`src/_astro/src/components/game/animals-desk.tsx:758-808`) |
| Night pass card with per-cohort sentence | no | no | no | A high-severity alert is raised per herd (`src/farmbench/engine/observe-alerts.ts:1666-1697`) and shows as one line in the journal alerts tab (`src/_astro/src/components/game/journal-panel.tsx:346-360`); there is no night resolution card |
| Bedding card: one state, change day, consistent everywhere | partial | partial | no | `beddingDry`/`beddingStale` come from `lastBeddingDay` against the 7-day window (`src/farmbench/engine/observe-views.ts:3597-3610`; `src/farmbench/engine/livestock-husbandry.ts:703`, `790`) but appear only as a board chip "Bedding stale" (`src/_astro/src/components/game/farm-board.tsx:102-107`) and a suggestion (`src/_astro/src/game/suggestions.ts:222-258`) |
| Brooder card: coverage, condition, protection in words | no | partial | no | `assessBrooder` scores temperature against an age target (`src/farmbench/engine/livestock-ration.ts:662-698`) and husbandry applies health loss and head loss (`src/farmbench/engine/livestock-husbandry.ts:453-470`); `brooderTempC` is set through `manage_livestock action:microclimate` (`src/farmbench/tools/livestock/livestock.ts:97`) and is not published in any observation |
| Creep zone card: access state and recorded effect | no | partial | no | `assessCreepZone` prices chilled piglets (`src/farmbench/engine/livestock-ration.ts:700-725`) and is applied at `src/farmbench/engine/livestock-husbandry.ts:471-484`; `creepZoneWarmed` is a tool input only, and no observation reports it |
| Task preview: cost, current state, expected risk change | partial | partial | no | The generic action dialog previews server `PreviewResult` lines (`src/_astro/src/components/game/action-dialog.tsx:65-200`); bedding is a catalog action (`src/_astro/src/game/action-catalog.ts:384-391`) but the preview is not written in cohort terms |
| Warnings: unprotected cohort, wet bedding > 1 day, falling condition | partial | partial | no | Only the newborn cold-wet alert exists (`src/farmbench/engine/observe-alerts.ts:1666-1697`) plus the colostrum window alert (`:2943-2955`); no wet-bedding-age or condition-trend warning |
| Mortality ledger with cause and protection | no | no | no | The herd History tab lists linked records generically (`src/_astro/src/components/game/animals-desk.tsx:745-751`; `src/_astro/src/game/herd-plan.ts:488-515`); no loss ledger attributes exposure or protection |
| Season recap newborn panel | no | no | no | `buildSeasonRecap` has no newborn section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No newborn surface owns one |
| Accessibility: words + icons, units, reduced motion, plain copy | partial | partial | no | The herd page tablist is keyboard-complete (`src/_astro/src/components/game/animals-desk.tsx:645-674`); no newborn surface exists to audit, and the glossary defines colostrum but not "cohort" or "creep zone" (`src/_astro/src/game/glossary.ts:158`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The newborn read is richer in the engine than on the wire.** `assessColdWetNewborn` returns a code, health penalty, newborn loss share, output multiplier and a note (`src/farmbench/engine/livestock-ration.ts:1273-1330`); the observation keeps only the boolean (`src/farmbench/engine/observe-views.ts:3625-3626`).
- **Brooder and creep state are invisible.** Their assessments change head loss (`src/farmbench/engine/livestock-husbandry.ts:453-484`), but neither `brooderTempC` nor `creepZoneWarmed` is in the herd observation, so the player cannot see what protection is in place.
- **Bedding state has no home.** It is a chip on the map and a suggestion, not a card with the day it changed; the same source drives both, so a visible card would already be consistent.
- **No cohort concept in the UI.** Newborns are a count on the herd (`src/farmbench/engine/observe-views.ts:3621`); the barn has no per-group list to which exposure, bedding or protection could attach.
- **No night resolution.** The alert fires before the night; after it, losses appear only as changed head counts in the next observation with no attribution line.
- **Husbandry notices are dropped.** Brooder-cold, creep-chilled and bedding-short messages are notices (`src/farmbench/engine/livestock-husbandry.ts:462-484`; `src/farmbench/engine/livestock.ts:497-510`), and `TurnContext` does not carry notices (`src/_elysia/app/src/sessions/observation.ts:1184-1206`).
- **No recap.** Nothing compares protected and unprotected nights, so a student cannot learn which protection paid (`src/_astro/src/game/season-recap.ts:295-303`).

## Proposed UX

- **Young stock tab** on the herd page (next to Health): a cohort list with one row per newborn group - `Age 4 d - 12 head - condition 82% - bedding damp - brooder 60% - creep access: no effect recorded` - and an exposure badge on the most at-risk row. With one cohort the tab shows the Night pass card directly; the list appears at two.
- **Night pass card:** the night's low, rain and wind, then one plain sentence per cohort - `Dry bedding, brooder covered, no loss` or `Wet bedding, no brooder, 2 lost` - with the cause words carrying an icon.
- **Bedding card:** one state (`dry`, `damp`, `wet`) with the day it changed and the task button; the state is the observation's own `beddingDry`, so every card agrees. The task preview reads `Bedding dry for cohort 3 - cost 4 kg straw - expected exposure down one step (estimate)`.
- **Brooder card:** coverage as a percentage of the cohort, the brooder's condition, and the assessed protection in words - `Brooder warm for day 4 target - no extra loss expected`. When the temperature is not reported, it says `unavailable - set brooder temperature in the microclimate form`.
- **Creep zone card:** access state plus what the engine records - `Creep warmed - 0 piglets lost` or `No effect recorded for this cohort` - never a promise of shelter.
- **Mortality ledger:** night, cohort, losses, cause line, and protection in place - `Night 3 - 4 C, 18 mm - cohort 3 wet bedding - 2 lost - no brooder`.
- **Warnings** on the herd card: `Cold-wet night forecast - cohort 3 unprotected - 12 head`, `Bedding wet for 2 days - cohort 2`, `Condition falling - cohort 1`.
- **Recap panel** `Newborns`: losses by night, protection in place, and one line comparing protected and unprotected nights.
- **Empty state:** "No newborn cohorts yet. Losses will appear after the first cold-wet night." with a link to the barn.
- **Primary flow:** cold-wet chip in the weather strip -> Young stock tab -> the most exposed cohort -> bed, brooder or creep task with a preview -> night resolves -> the ledger attributes the result -> the recap at season end.

## Data and server needs

- Publish the full cold-wet assessment per herd or cohort on the observation instead of the boolean: `code`, `exposure`, `newbornLossShare`, `outputMultiplier` and `note` (`src/farmbench/engine/livestock-ration.ts:1273-1330`), typed beside `newbornHead` (`src/farmbench/engine/observe.ts:1283-1285`).
- Project `brooderTempC`, `creepZoneWarmed`, `daysSinceBirth`, `shelterKind` and the brooder/creep assessment notes into the herd observation (`src/farmbench/engine/livestock-husbandry.ts:453-484`); they exist in `HerdState` but are not observed.
- Publish a bedding block with `state`, `daysSinceChange` and `source` from `lastBeddingDay` (`src/farmbench/engine/observe-views.ts:3597-3610`).
- Carry husbandry and bedding notices into `TurnContext` (`src/farmbench/engine/livestock-husbandry.ts:462-484`; `src/farmbench/engine/livestock.ts:497-510`; `src/_elysia/app/src/sessions/observation.ts:1184-1206`).
- Add preview details for `husbandry_task task:bedding` and `manage_livestock action:microclimate` (brooder temp, creep warmth): cost, current state and expected risk change labeled an estimate.
- Expose a per-cohort loss record (night, head lost, cause, protection) from the birth/detail settlement (`src/farmbench/engine/livestock-detail-tick.ts:461-503`, `575-580`), or an engine-written ledger row the herd History tab can link.
- Type a `newborn` block in the protocol near `TurnContext` (`src/_elysia/app/src/protocol.ts:1191-1200`) and a newborn section in the recap input (`src/_astro/src/game/season-recap.ts:295-303`).

## Accessibility

- Keyboard path: Barn desk -> Young stock tab -> cohort row -> bedding/brooder card -> preview -> confirm; the tablist already supports arrows, Home and End (`src/_astro/src/components/game/animals-desk.tsx:608-626`).
- Bedding state and exposure use a word plus an icon, never colour alone; losses are always written as head counts.
- °C, mm, percent and head with tabular figures; every projected risk change is marked `estimate`.
- Reduced motion: the Night pass resolves as a static card and no animal distress animation plays.
- Plain copy: "cohort" is "a group of newborns of the same age" and "creep zone" is "a small sheltered area the young can reach but adults cannot" - add both to the glossary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** newborns are fragile, wet plus cold is dangerous, and shelters help.
- **Likely misconception:** that any shelter counts - the Night pass shows protection as assessed coverage, and the creep card reports when a zone has no recorded effect, so built is taught as different from effective.
- **First success:** getting one cohort through a cold-wet night with dry bedding and full brooder coverage and no loss.
- **Teaching order:** exposure -> bedding -> brooder -> creep zone -> night pass -> mortality ledger -> recap.
- **Safe practice:** Practice mode; tasks are previewed, the first cold night is mild, and bedding can be redone the same day.

## Usability risks

- **Bedding status contradicts itself between cards** - prevention: one bedding state from one observation field is shown everywhere and the card names its source; recovery: the journal keeps the last change day.
- **A protection is assumed to work** - prevention: the card shows assessed coverage and says "no effect recorded" when the engine reports none; recovery: the ledger compares protected and unprotected nights.
- **Losses are read as bad luck** - prevention: each loss row names exposure and protection; recovery: the recap groups losses by cause.
- **Trust risk: coverage and risk percentages look exact** - prevention: they are labelled assessments with their inputs; unavailable assessments are stated as unavailable.

## Emotional experience and pacing

- **Before:** a quiet worry as the forecast turns.
- **During:** care and urgency while checking cohorts and placing protection.
- **After:** relief when the night passes clean, or a heavy but fair accounting when it does not.
- **Peak and ending:** the peak is the Night pass resolving; the ending is the ledger's attribution. Remove helplessness: every loss has a named cause and a next action.

## Juice and feedback moments

- **Cold-wet chip appears** (level 1): the weather strip shows the chip with the night's low and rain; reduced motion: static chip; sound: none.
- **Night pass resolves** (level 2): the cohort rows settle their risk flags and the loss count appears; reduced motion: final rows; sound: a low barn ambience, opt-in.
- **Cohort survives protected** (level 3, first time only): the exposure badge clears and the brooder coverage stamp lands; reduced motion: final stamps; sound: a soft contented animal sound, opt-in.

## Open questions

- Is a per-cohort card or a per-night list the better primary view for a student?
- Should the creep-zone card be hidden until the engine can record its effect, or shown with the honest "no effect recorded" line?
- How much animal distress should the copy imply without being upsetting for a school audience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each cohort shows exposure, bedding state, brooder coverage and creep access before a task.
- [ ] Bedding status is consistent across every card and changes only through a recorded task.
- [ ] A cold-wet night resolves with risk flags, protection counted, and losses attributed.
- [ ] A creep zone with no recorded effect for a cohort says so instead of promising shelter.
- [ ] The mortality ledger and the recap explain each loss by exposure and protection.
- [ ] Any assessment the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- The cold-wet newborn, brooder and creep assessments, herd discipline, body condition and the nightly livestock tick are engine systems; the UI displays their output (`src/farmbench/engine/livestock-ration.ts:662-725`, `1273-1330`; `src/farmbench/engine/livestock-husbandry.ts:453-484`).
- Mortality, health and welfare settlement remain engine authority (`src/farmbench/engine/livestock-detail-tick.ts`).
- The bedding-dry window and creep-zone effectiveness for tracked cohorts are engine wiring concerns; the UI reports their state honestly (`src/farmbench/engine/livestock-husbandry.ts:703`, `790`, `819`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The newborn read is richer in the engine than on the wire.** `assessColdWetNewborn` returns a code, health penalty, newborn loss share, output multiplier and a note (`src/farmbench/engine/livestock-ration.ts:1273-1330`); the observation keeps only the boolean (`src/farmbench/engine/observe-views.ts:3625-3626`).
  - **Brooder and creep state are invisible.** Their assessments change head loss (`src/farmbench/engine/livestock-husbandry.ts:453-484`), but neither `brooderTempC` nor `creepZoneWarmed` is in the herd observation, so the player cannot see what protection is in place.
  - **Bedding state has no home.** It is a chip on the map and a suggestion, not a card with the day it changed; the same source drives both, so a visible card would already be consistent.
  - **No cohort concept in the UI.** Newborns are a count on the herd (`src/farmbench/engine/observe-views.ts:3621`); the barn has no per-group list to which exposure, bedding or protection could attach.
  - **No night resolution.** The alert fires before the night; after it, losses appear only as changed head counts in the next observation with no attribution line.
  - **Husbandry notices are dropped.** Brooder-cold, creep-chilled and bedding-short messages are notices (`src/farmbench/engine/livestock-husbandry.ts:462-484`; `src/farmbench/engine/livestock.ts:497-510`), and `TurnContext` does not carry notices (`src/_elysia/app/src/sessions/observation.ts:1184-1206`).
  - **No recap.** Nothing compares protected and unprotected nights, so a student cannot learn which protection paid (`src/_astro/src/game/season-recap.ts:295-303`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
