# Cold-wet-newborn - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/24-cold-wet-newborn-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the swine Litter tab shows newborn head, bedding dry/stale, a cold-wet risk flag and condition score, a bedding-age badge and a cold-wet alert exist, and brooder/creep settings are engine tools; but there is no Young stock tab, cohort list, night pass, brooder coverage, creep access state or mortality ledger, and bedding freshness is judged by two different windows on two surfaces.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/24-cold-wet-newborn-farmer.e2e.ts` · 13 expected · 2 unexpected · 0 flaky · 93 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Each cohort shows exposure, bedding state, brooder coverage and creep access before a… | UNEXPECTED FAIL | Error: the newborn block is published · expect(received).toContain(expected) // indexOf · Expected substring: "newborn" · Received string: "{\"turnId\":\"476e791d-3448-4757-bcb4-9f8907a6f3c8\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-24-c-75aa9-creep-access-before-a-task-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-24-c-75aa9-creep-access-before-a-task-/error-context.md) |
| Bedding status is consistent across every card and changes only through a recorded task | gap holds | gap: bedding is judged by a 7-day window on the herd view but 2 days in the newborn alert (and a 7-day badge elsewhere), so the same herd can read dry in one place and at risk in another; no shared state carries a last-change day (CN-03: four windows, and the view ignores the year boundary) [assertion: Error: expect(locator).toBeVisible() failed] |
| A cold-wet night resolves with risk flags, protection counted, and losses attributed | gap holds | gap: the nightly husbandry pass settles losses, but no card presents the night's low, rain, wind, flags, protection counted and outcome per cohort (CN-02: cold-wet and creep losses ignore tracked newborn cohorts) [assertion: Error: expect(locator).toBeVisible() failed] |
| A creep zone with no recorded effect for a cohort says so instead of promising shelter | gap holds | gap: creepZoneWarmed is a priced tool input assessed by the engine, but no access state, zone picker or 'no effect recorded' note reaches the player (CN-02: tracked cohorts never reach the creep assessment; CN-05: warmth is herd-wide with no capacity or operating cost) [assertion: Error: expect(locator).toBeVisible() failed] |
| The mortality ledger and recap explain each loss by exposure and protection | gap holds | gap: losses are only added to head lost - no ledger row names night, cohort, loss, cause and protection in place, and the recap has no newborn panel (CN-02: settlement only honours the daysSinceBirth/calved path) [assertion: Error: expect(locator).toBeVisible() failed] |
| Any assessment the engine does not publish shows an honest unavailable state | gap holds | gap: brooder coverage and creep-zone assessments are not rendered at all, so none can show an unavailable state distinct from 100% (CN-08: missing weather fails open in assessColdWetNewborn) [assertion: Error: expect(locator).toBeVisible() failed] |
| A bedding, brooder or creep task ends in an in-dialog receipt with the cohort, the… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-24-c-5c274-parate-from-the-Night-pass-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-24-c-5c274-parate-from-the-Night-pass-/error-context.md) |
| Task dialogs preselect the cohort, list only brooders and reachable creep zones, and… | gap holds | gap: the bedding dialog has no cohort preselected from a cohort row, no brooder or creep-zone pickers and no bounded bedding stepper - brooder and creep are All-tools form inputs only (CN-07: the fallback schema even lists an unregistered manage_microclimate tool) [assertion: Error: expect(locator).toBeVisible() failed] |
| A cohort whose bedding is already dry is a disabled row with its last change day and… | gap holds | gap: there is no cohort bedding row (bedding is only a welfare component or a care badge), so a dry cohort cannot stay listed disabled with its last change day and reason (CN-04: a never-bedded herd is wet for cold-wet but exempt from winter shortfall) [assertion: Error: expect(locator).toBeVisible() failed] |
| A missing coverage assessment reads "not assessed", distinct from 100% | gap holds | gap: no brooder coverage figure is rendered, so there is no "not assessed" state to distinguish from 100% (CN-09: brooder temperature is not readable from status) [assertion: Error: expect(locator).toBeVisible() failed] |
| The Young stock tab at 360 px has no horizontal overflow, the bedding dialog is axe… | gap holds | gap: there is no Young stock tab and no bedding dialog, so neither their 360 px fit nor an icon-plus-text bedding state can be checked [assertion: Error: no serious or critical axe violations] |
| A test names the behaviour: the bedding state is identical on every card and changes… | gap holds | gap: no shared bedding state exists across a cohort list, bedding card and brooder card, so it can neither agree nor change only through a recorded task (CN-03: the same concept is measured four ways) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Each cohort shows exposure, bedding state, brooder coverage and creep access before a…` fails before its gap marker: Error: the newborn block is published · expect(received).toContain(expected) // indexOf · Expected substring: "newborn" · Received string: "{\"turnId\":\"476e791d-3448-4757-bcb4-9f8907a6f3c8\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".
- **New truth** - `A bedding, brooder or creep task ends in an in-dialog receipt with the cohort, the…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..



### Notes
- `get_herd_status` returns no `details` - `"newborn"` (and `/coldWetRisk|beddingDry/`) is absent from results `[{"ok":true,"name":"get_herd_status"}]`.
- 1 test (`A bedding, brooder or creep task...`) times out clicking `getByRole('dialog').getByRole('button', { name: 'Review' })`: the button is disabled while the `Apply lime` dialog has the required `Tons per acre` field empty and the implement still on `Choose...` (page snapshot).
<!-- test-run-evidence:end -->

## What the prompt asks for

- See exposure: cold and wet forecast beside each newborn cohort's shelter, bedding and protection.
- Assess honestly: the cold-wet assessment, risk flags and protection coverage, with unavailable assessments stated rather than guessed.
- Keep bedding dry: bedding status consistent across every card, and a bedding task visibly changes the risk state.
- Place protection: brooder coverage and creep-zone access with their real effect on losses, or an honest "no effect recorded".
- Settle mortality: neonatal losses attributed to exposure and to the protection that was or was not in place.
- Learn the trade: a recap of which nights cost the most and what protection would have changed.
- Three modes: a Guided Farm Young stock tab, brief Manual husbandry forms with cohort pickers, and a cockpit of the calls made and deltas returned.
- Robust states: an empty "no newborn cohorts yet" state, "not assessed" distinct from 100%, and a receipt separate from the night pass.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cohort exposure list | partial | partial | partial | The swine Litter tab lists newborns, bedding, cold-wet risk, heat danger and condition for a herd (`src/_astro/src/components/game/animals-desk.tsx:1287-1330`; fields `src/_astro/src/game/herd-plan.ts:53-78`); it is one tab for one species (`herd-plan.ts:1114-1119`), with no per-cohort rows, shelter, coverage or creep access |
| Cold-wet assessment | partial | partial | no | The engine returns a code, health penalty, newborn loss share, output multiplier and a note (`src/farmbench/engine/livestock-ration.ts:1273-1322`); the UI reduces it to `Cold-wet risk: yes` (`animals-desk.tsx:1300-1302`) and the alert quotes the note (`src/farmbench/engine/observe-alerts.ts:1750-1780`) |
| Bedding state, consistent everywhere | partial | partial | no | The herd view uses a 7-day dry window (`src/farmbench/engine/observe-views.ts:4225-4245`; `src/farmbench/engine/livestock-husbandry.ts:703`) while the newborn alert uses 2 days (`observe-alerts.ts:1754`); a third surface shows `Bedding Nd` with a red badge past 7 (`animals-desk.tsx:2155-2165`; `herd-plan.ts:110-129`) |
| Brooder coverage | no | partial | no | Brooder temperature is a herd setting priced by the microclimate tool (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1174-1270`) and assessed by the engine (`livestock-ration.ts:662-695`); it is absent from the herd snapshot (`herd-plan.ts:36-78`) and no card shows coverage or condition |
| Creep-zone access and effect | no | partial | no | `creepZoneWarmed` is a priced tool input (`registry-livestock-husbandry.ts:1186-1260`) assessed by the engine (`livestock-ration.ts:700-720`); no access state, zone picker or "no effect recorded" note reaches the player |
| Night pass as a settled record | no | no | no | The nightly husbandry pass settles losses and notices (`src/farmbench/engine/livestock-husbandry.ts:568-590`) but no card presents the night's low, rain, wind, flags and outcome per cohort |
| Mortality ledger with attribution | no | no | no | Losses are added to head lost in the pass (`livestock-husbandry.ts:580-590`); no ledger row names night, cohort, loss, cause and protection in place |
| Task dialog for bedding, brooder, creep | partial | partial | no | Bedding is a Guided verb (`src/_astro/src/game/action-catalog.ts:622-630`); brooder and creep are All-tools form inputs (`registry-livestock-husbandry.ts:1174-1270`); the generic ActionDialog gives preview and receipt (`src/_astro/src/components/game/action-dialog.tsx:86,443-460`) |
| Season recap newborn panel | no | no | no | No newborn rows in the recap (`src/_astro/src/game/season-recap.ts:355-421,530-580`) |
| Empty and not-assessed states | no | no | no | The Litter tab has a "not published" line (`animals-desk.tsx:1315-1327`); no surface owns "no newborn cohorts yet" or a distinct "not assessed" |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No Young stock surface.** The only newborn view is the swine Litter tab (`animals-desk.tsx:1287-1330`); there is no cohort list across species, no exposure badge and no per-cohort actions.
- **Bedding contradicts itself.** Seven days on the herd view (`observe-views.ts:4234-4238`), two days in the alert (`observe-alerts.ts:1754`), seven on the badge (`animals-desk.tsx:2156`). The same herd can read `dry` in one place and `at risk` in another, which the prompt explicitly calls a bug to prevent.
- **The cold-wet assessment is flattened to a boolean.** The exposure, loss share and output multiplier from `assessColdWetNewborn` (`livestock-ration.ts:1273-1322`) are never shown, so the player cannot see why.
- **Brooder and creep are invisible.** Their state exists in the tool and the engine, but not in the herd snapshot (`herd-plan.ts:36-78`), so coverage, condition and access cannot be shown.
- **No night pass and no ledger.** The settled night (`livestock-husbandry.ts:568-590`) has no player-facing record and no attribution.
- **No "no effect recorded" state.** Creep warmth either helps or the card says nothing; the engine's judgement is not surfaced.
- **No recap.** The season never says which nights cost the most or what protection would have changed.
- **The receipt is generic.** The action receipt exists (`action-dialog.tsx:443-460`) but does not show protection before -> after.

## Proposed UX

- **Young stock tab on the Animals desk** (all species with newborns, not only swine) with one cohort row each: `Cohort 3 · 9 days · 24 head`, body condition, bedding state, brooder coverage, creep access, and an exposure badge on the most at-risk row.
- **Night pass card:** the night's low, rain and wind, then one plain sentence per cohort - `Dry bedding, brooder covered, no loss` or `Wet bedding, no brooder, 2 lost` - with the pass marked settled and the date.
- **Bedding card:** one dry/damp/wet state per cohort with the day it changed and its source; the same value is used on the cohort row, the alert and the badge. A bedding task is the only way it changes, and the receipt shows `bedding dry: no -> yes`.
- **Brooder card:** coverage as a percentage of the cohort, the brooder's condition, and the assessed protection in words (`warm at day 9, target 30 °C`). A missing assessment reads `not assessed` with the reason, visually distinct from 100%.
- **Creep-zone card:** access state and what the engine records; when a tracked cohort gets no recorded benefit, `no effect recorded for this cohort` instead of promising shelter.
- **Task dialog:** cohort preselected and shown by age and head count, the brooder a picker of available brooders with condition, the creep zone a picker of zones the cohort can reach, and bedding quantity a bounded stepper with its unit. Preview names the cohort, cost, current state and the expected risk change as an estimate.
- **In-dialog receipt:** cohort, task, protection before -> after and cost, with `Do another cohort` and `Done`; the Night pass stays the separate settled record.
- **Mortality ledger:** night, cohort, losses, cause line and protection in place, with the recap grouping losses by cause.
- **Empty state:** `No newborn cohorts yet. Losses will appear after the first cold-wet night.` with a link to the barn.
- **Primary flow:** Young stock tab -> cohort -> bedding or brooder card -> preview -> confirm -> receipt -> night pass -> ledger -> recap.
- **Progressive disclosure:** one cohort and a single night pass for a new player; brooders and creep zones after the first lossy cold-wet night; multi-cohort protection comparison later.

## Data and server needs

- One bedding-state authority: publish the state, its age and the window used (the 7-day constant, `livestock-husbandry.ts:703`), and make the alert read the same value instead of its local 2-day test (`observe-alerts.ts:1754`).
- Publish per-cohort rows: age days, head, condition, bedding state, brooder coverage and creep access.
- Publish the full cold-wet assessment (code, exposure, loss share, output multiplier) with an `estimate` basis from `livestock-ration.ts:1273-1322`.
- Publish brooder condition and assessed coverage, and creep-zone reachability and recorded effect (or an explicit none) from `livestock-ration.ts:662-720`.
- Publish a settled Night pass record per cohort: low, rain, wind, risk flags, protection counted, losses and health changes.
- Publish mortality ledger rows with cause and protection in place from the nightly pass (`livestock-husbandry.ts:568-590`).
- Add `brooderTempC`, `creepZoneWarmed` and `predatorProofed` to the herd projection (`herd-plan.ts:36-78`) so the cards can show what the tools set.
- Recap rows: nights with a loss, protection comparison and condition trend.

## Accessibility

- Keyboard path: Barn desk -> Young stock tab -> cohort -> bedding or brooder card -> confirm; focus returns to the cohort row.
- Bedding state and exposure use words and icons as well as colour; exposure badges announce their word and reason; losses are always written as numbers.
- Temperatures in °C, rain in mm, coverage in %, losses in head.
- Reduced motion: the Night pass resolves as a static card; no animal distress animation.
- At 360 px the tab, cohort rows and task dialogs fit in one column with no horizontal overflow; each cohort row's action buttons are 44 px targets.
- Axe serious/critical clean with the bedding dialog open; bedding state is text plus icon, never colour alone.
- First-use plain copy: "cohort = a group of newborns of the same age", "creep zone = a small sheltered area the young can reach but adults cannot".

## Player mental model and learnability

- **Prerequisites:** newborns are fragile, wet and cold are dangerous, and shelters help.
- **Likely misconception:** any shelter counts. The Night pass shows protection as assessed coverage and the creep card reports when a zone has no recorded effect, so the player learns the difference between built and effective.
- **First success:** getting a cohort through a cold-wet night with dry bedding and full brooder coverage and no loss.
- **Teaching order:** exposure -> bedding -> brooder -> creep zone -> night pass -> mortality ledger -> recap.
- **Safe practice:** Practice mode; a task can be previewed, and the first cold night is mild.

## Usability risks

- **Bedding status contradicts itself between cards** - prevention: one bedding state shown everywhere with its source and window; recovery: the journal keeps the last change.
- **A protection is assumed to work** - prevention: the card shows assessed coverage and says "no effect recorded" when the engine reports none; recovery: the ledger compares protected and unprotected nights.
- **Losses are read as bad luck** - prevention: each loss row names exposure and protection; recovery: the recap groups losses by cause.
- **Trust risk: coverage and risk percentages look exact** - prevention: they are labelled assessments with their inputs, and unavailable assessments are stated; recovery: the Night pass reports what was counted.
- **A bedding task is disabled with no visible reason** - prevention: an already-dry cohort stays listed with its last change day and the reason; recovery: the card offers the next due cohort.
- **A missing brooder-coverage assessment reads as full protection** - prevention: "not assessed" renders distinctly from 100% and the row says why; recovery: the Night pass reports actual protection.

## Emotional experience and pacing

- **Before:** a quiet worry as the forecast turns.
- **During:** care and urgency while checking cohorts and placing protection.
- **After:** relief when the night passes clean, or a heavy but fair accounting when it does not.
- **Peak and ending:** the peak is the Night pass resolving; the ending is the ledger's attribution. Remove helplessness: every loss has a named cause and a next action.

## Juice and feedback moments

- **Cold-wet chip appears** (level 1): the weather strip shows the chip with the night's low and rain; reduced motion: static chip; sound: none.
- **Night pass resolves** (level 2): the cohort rows settle their risk flags and the loss count appears with a short hush; reduced motion: final rows; sound: a low barn ambience, opt-in.
- **Cohort survives protected** (level 3, milestone): the exposure badge clears and the brooder coverage stamp lands; reduced motion: final stamps; sound: a soft contented animal sound, opt-in.
- **Decision surfaces stay level 1:** the task dialog never animates while a choice is open.

## Open questions

- Is a per-cohort card or a per-night list the better primary view for a student?
- Should the creep-zone card ever be hidden until the engine can record its effect?
- How much animal distress should the copy imply without being upsetting for students?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each cohort shows exposure, bedding state, brooder coverage and creep access before a task.
- [ ] Bedding status is consistent across every card and changes only through a recorded task.
- [ ] A cold-wet night resolves with risk flags, protection counted, and losses attributed.
- [ ] A creep zone with no recorded effect for a cohort says so instead of promising shelter.
- [ ] The mortality ledger and recap explain each loss by exposure and protection.
- [ ] Any assessment the engine does not publish shows an honest unavailable state.
- [ ] A bedding, brooder or creep task ends in an in-dialog receipt with the cohort, the task, protection before -> after and the cost, separate from the Night pass.
- [ ] Task dialogs preselect the cohort, list only brooders and reachable creep zones, and use a bounded unit-labelled bedding stepper.
- [ ] A cohort whose bedding is already dry is a disabled row with its last change day and reason.
- [ ] A missing coverage assessment reads "not assessed", distinct from 100%.
- [ ] The Young stock tab at 360 px has no horizontal overflow, the bedding dialog is axe serious/critical clean, and bedding state is text plus icon.
- [ ] A test names the behaviour: the bedding state is identical on every card and changes only through a recorded task.

## Core dependencies (out of scope)

- The cold-wet newborn, brooder and creep-zone assessments, herd discipline, body condition and the nightly livestock tick are engine systems (`livestock-ration.ts:662-720,1273-1322`; `livestock-husbandry.ts:568-590`); the UI displays their output.
- Mortality, health and welfare settlement remain engine authority.
- The bedding-dry window and creep-zone effectiveness for tracked cohorts are engine wiring concerns; the UI reports their state honestly.
