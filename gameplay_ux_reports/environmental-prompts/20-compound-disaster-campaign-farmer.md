# Compound disaster campaign - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - incidents expose playbook remainders, deadlines and per-action costs, and the Disaster desk shows the compound factor and a campaign id; but there is no campaign timeline, no decomposition of the compound total, no lead-time playbook drawer, no replant-squeeze dialog and no per-stage damage ledger.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/20-compound-disaster-campaign-farmer.e2e.ts` · 12 expected · 2 unexpected · 0 flaky · 87 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The campaign timeline shows all scheduled stages, dates and magnitude bands | UNEXPECTED FAIL | Error: the campaign catalog is published · expect(received).toContain(expected) // indexOf · Expected substring: "availableCampaigns" · Received string: "{\"turnId\":\"b2b0ac56-3e46-4230-a1de-71d6babeb81a\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_disaster_campaign\",\"details\":{\"active\":false… (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-20-c-ab731--dates-and-magnitude-bands-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-20-c-ab731--dates-and-magnitude-bands-/error-context.md) |
| The damage view separates the sum of stages from compound amplification | gap holds | gap: one compoundFactor number is applied to loss per day and shown only as `×N` in a hint - nothing splits the stage sum from the amplification or names which hazards overlap; F-04 shows the readers take the first active event's stamp instead of the maximum, so the applied factor can be lower than the actual overlap [assertion: Error: expect(locator).toBeVisible() failed] |
| Each playbook shows cost, crew, lead time and a protection estimate before commit | gap holds | gap: incident rows list remaining options with a label and cost only - no "what it protects", crew, lead time or protection range - and there is no playbook drawer [assertion: Error: expect(locator).toBeVisible() failed] |
| The replant squeeze previews seed, labour, window and expected stand | gap holds | gap: the stand card shows the engine replant trigger and target, but there is no squeeze dialog with a window countdown, seed-rate stepper or keep-versus-replant lines; the engine squeeze is real (100 kg seed, 0.85 yield factor, 3-day deadline) but F-07 shows the replant can target the wrong field and consume any seed lot [assertion: Error: expect(locator).toBeVisible() failed] |
| Unscheduled stages and unpublished values show honest unavailable states | gap holds | gap: no campaign surface exists to own a "not scheduled" row or an honest unavailable value [assertion: Error: expect(locator).toBeVisible() failed] |
| A playbook, claim, replant or accept ends in an in-dialog receipt with the stage,… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-20-c-a966c-t-and-compound-ledger-line-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-20-c-a966c-t-and-compound-ledger-line-/error-context.md) |
| The squeeze dialog preselects the field, uses a crop picker and a bounded unit-labelled… | gap holds | gap: there is no squeeze dialog, no crop picker, no bounded seed-rate stepper defaulted to the normal rate and no window countdown [assertion: Error: expect(locator).toBeVisible() failed] |
| A too-late playbook is a disabled option with its lead-time reason and the remaining… | gap holds | gap: no playbook options exist, and remainingActionOptions carry no lead time - a too-late action cannot be explained as disabled ('needs 2 days' lead time; hail lands tomorrow') [assertion: Error: expect(locator).toBeVisible() failed] |
| Unscheduled stages read "not scheduled", and damage estimates are marked until settled… | gap holds | gap: no stage rows exist, and damage is only an event total with no estimate/settled flag or timestamp (F-03: the authored raw severity is stored but not priced) [assertion: Error: expect(locator).toBeVisible() failed] |
| The timeline table at 360 px has no horizontal overflow, the squeeze dialog is axe… | gap holds | gap: there is no campaign timeline table, no squeeze dialog and no hazard stack with a text summary [assertion: Error: no serious or critical axe violations] |
| A test names the behaviour: the compound view separates the sum of stages from the… | gap holds | gap: no compound view exists; the Disaster desk never shows a stage sum beside an amplification factor [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The campaign timeline shows all scheduled stages, dates and magnitude bands` fails before its gap marker: Error: the campaign catalog is published · expect(received).toContain(expected) // indexOf · Expected substring: "availableCampaigns" · Received string: "{\"turnId\":\"b2b0ac56-3e46-4230-a1de-71d6babeb81a\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_disaster_campaign\",\"details\":{\"active\":false….
- **New truth** - `A playbook, claim, replant or accept ends in an in-dialog receipt with the stage,…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..



### Notes
- `get_disaster_campaign` returns only `{"ok":true,"name":"get_disaster_campaign","details":{"active":false}}` - the `availableCampaigns` catalog is absent, so no scheduled stage, date or magnitude band reaches the timeline test.
- 1 test (`A playbook, claim, replant or accept ends in an in-dialog receipt...`) times out clicking `getByRole('dialog').getByRole('button', { name: 'Review' })`: the button is disabled while the `Apply lime` dialog has the required `Tons per acre` field empty and the implement still on `Choose...` (page snapshot).
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the campaign: scheduled stages on a timeline with dates, hazard names and magnitude bands, not a surprise each morning.
- Watch it compound: overlapping hazards amplify through a compound factor shown as one stacked loss with its parts, never independent events that hide the overlap.
- Respond with playbooks: scout, claim, protect, replan entries that produce real actions and real costs.
- Survive the squeeze: a final time-bounded replant window previewing seed, labour and yield consequences.
- Keep the record: every stage, response and loss in the journal so the season reads as a story with a receipt.
- Learn from the campaign: the recap scores the response, not just the damage.
- Three modes: a Guided Farm campaign surface, brief Manual forms, and a cockpit view of stages, magnitudes, compound inputs, calls and results.
- Honest states: an empty "no campaign this year" state and "not scheduled" rows for stages that did not schedule.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Campaign presence and name | partial | partial | partial | The event card's hint appends `· compound ×N` and `· campaign <id>` (raw id) (`src/_astro/src/components/game/disaster-desk.tsx:85`); fields exist on the wire (`src/_elysia/app/src/protocol.ts:2266-2267`); the desk is reachable only through the Office dialog (`src/_astro/src/components/game/office-dialog.tsx:223-226,260`) |
| Stage timeline with dates and bands | no | no | no | Campaigns are engine scripts with `offsetDays`, `durationDays`, `severity` and notes (`src/farmbench/engine/weather-compound-disasters.ts:18-45,47-259`); no projection publishes the steps, and the card shows only days active/remaining (`protocol.ts:2260-2270`) |
| Compound decomposition | no | no | no | One `compoundFactor` number is applied to loss per day (`src/farmbench/engine/emergency-response.ts:630-689`) and shown as `×N` in a hint (`disaster-desk.tsx:85`); no sum-of-stages vs amplification split anywhere |
| Playbook actions with cost | partial | partial | partial | Incident rows list `remainingActionOptions` with label and `costCents` (`protocol.ts:2372-2396`; `src/_astro/src/components/game/security-desk.tsx:168-260`) and the `respond-incident` verb targets an incident (`src/_astro/src/game/action-catalog.ts:1527-1536,1644-1660`); no lead time, no protection estimate |
| Filed-aid ledger and response recap | partial | no | no | Shared recovery ceiling with sources (`disaster-desk.tsx:20-64`; `protocol.ts:2240-2256`), aid pools (`disaster-desk.tsx:262-284`), advisory containment rate and response score (`disaster-desk.tsx:157-223`) |
| Replant squeeze decision | no | partial | no | Stand card shows the engine's replant trigger and target (`src/_astro/src/components/game/field-stand-card.tsx:219-247,296-360,438-440`); terminate/replant is a field-work order (`src/farmbench/tools/registry/field-work.ts:580`); no window countdown or keep-vs-replant comparison |
| Per-stage damage ledger | no | no | no | Event card shows severity, days active and affected systems only (`disaster-desk.tsx:66-155`); no damage rows per stage or field |
| In-dialog receipt | partial | partial | no | The generic ActionDialog previews then shows a settlement receipt (`src/_astro/src/components/game/action-dialog.tsx:86,427-460,883`); there is no campaign receipt with a compound ledger line |
| "Not scheduled" and empty states | no | no | no | No campaign surface exists to own them |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No campaign object reaches the player.** The engine has named campaigns with staged shocks (`weather-compound-disasters.ts:47-259`), but the dashboard only receives `campaignId` on an event (`protocol.ts:2267`) - a raw identifier on a player surface.
- **The compound story is a multiplier in a tooltip.** The hint `compound ×1.4` (`disaster-desk.tsx:85`) neither separates the stage sum from the amplification nor names which hazards overlap; the calculation lives in `emergency-response.ts:630-689`.
- **No timeline, no bands, no "next stage".** A player cannot prepare: the event card gives days remaining but not what lands next or when (`disaster-desk.tsx:66-155`).
- **Playbooks are anonymous actions.** `remainingActions`/`remainingActionOptions` list ids and costs (`protocol.ts:2380-2396`) with no "what it protects", crew, lead time or protection range, so a too-late action cannot be explained as disabled.
- **The squeeze is a stand card, not a decision.** `replantRecommended` is a boolean on the field (`field-stand-card.tsx:219-247`); there is no seed-rate stepper, window clock, or keep-vs-replant lines.
- **Damage is not attributed.** No per-stage, per-field damage rows with estimate/settled timestamps exist, so the recap cannot show what each stage cost.
- **The recap scores the response but not the campaign.** `ResponseRecap` shows an advisory score (`disaster-desk.tsx:157-223`) and nothing compares stages, responses and outcome across the campaign.
- **Everything is two dialogs deep.** The Disaster desk and the Incidents board are inside the Office dialog (`office-dialog.tsx:223-226,260`).

## Proposed UX

- **Campaign banner in the Weather strip** when a campaign is active: name, next stage and a countdown - calm amber, never a siren - with one `Open campaign` verb that selects the timeline card.
- **Campaign timeline card** (Disaster desk, above the recovery ledger): four stage rows - wind, hail, flood, squeeze - each with a date band (`day 112-114`, never a single day), a magnitude band (`moderate to severe`), a state chip (upcoming / active / past) and an `affected: North 40, Home` line. Rows without a scheduled step read `not scheduled` with the reason.
- **Hazard stack:** one horizontal bar split by hazard, colour + name + icon, with the compound total at the end. Its accessible description and a line below read `Stages sum to $4,200; overlap raises it to $5,880 (×1.4)`. Never only the bar.
- **Playbook drawer:** rows for scout, shelter, claim, replan and brace. Each row shows what it protects, cost, crew, lead time and a protection estimate range. A too-late entry stays listed and disabled: `needs 2 days' lead time; hail lands tomorrow` with the remaining options beside it.
- **Confirm and receipt:** the generic action preview is kept; the receipt inside the drawer repeats stage, response, cost posted and the compound ledger line, with `Do another` and `Done`.
- **Squeeze dialog:** field preselected from the ledger and shown with its stand, crop picker, bounded seed-rate stepper defaulted to the field's normal rate with its unit, a read-only countdown, and keep-versus-replant lines that update as the rate changes. Ends on a receipt; it never closes into a toast.
- **Damage ledger:** per stage and per field rows, each marked `estimate` with a timestamp until settled, then the settled figure kept beside the estimate for comparison, with a source link into the journal.
- **Empty state:** `No campaign this year. The weather is ordinary - the timeline appears when a campaign is scheduled.` **Unavailable:** `not scheduled` per row, never a guessed date.
- **Primary flow:** banner -> timeline -> open a stage -> choose a playbook -> preview cost, crew and protection -> confirm -> receipt -> watch the stage land and the ledger update -> squeeze -> recap.
- **Progressive disclosure:** banner and one playbook in the first campaign; the full stack, claims and the squeeze mid game; multi-campaign comparison later.

## Data and server needs

- Project the active campaign's name and steps (kind, offset, duration, severity, note) from the engine script into `DeskViews`, so the timeline is not reconstructed from an id.
- Publish stage date bands and magnitude bands with a basis; a band is a range, never a point.
- Publish the compound decomposition: the sum of stage losses and the amplification applied, from the same engine calculation (`emergency-response.ts:630-689`), not UI arithmetic.
- Extend `remainingActionOptions` with lead time, protection estimate range and the reason an option is late (`protocol.ts:2380-2396`).
- Publish per-stage, per-field damage rows with an `estimate | settled` flag and a timestamp.
- Publish the squeeze window (open/close day), normal seed rate, expected stand and the keep-versus-replant comparison inputs.
- Publish claim status transitions (filed, missing documents, claim on file) on the event view (`protocol.ts:2271-2280`).
- Recap rows: stages faced, responses taken, cost, damage settled and the advisory response score.

## Accessibility

- The timeline is a real table underneath the visual, keyboard-navigable; each row's name reads its stage, date band and state, and stays readable at 360 px stacked per row with no horizontal overflow.
- Hazard colours always pair with names and icons; the hazard stack has a text summary as its accessible description.
- Damage, cost and seed rates use tabular figures with units; bands are written as ranges and marked `estimate`.
- Reduced motion: the stack settles without sweeping and the banner does not pulse.
- Playbook rows keep 44 px targets; the squeeze dialog is axe serious/critical clean with focus trapped and Escape returning to the campaign card.
- First-use tooltips for "compound", "band" and "squeeze".

## Player mental model and learnability

- **Prerequisites:** storms damage crops and structures; a response takes time, crew and money; insurance aids are filed after a loss.
- **Likely misconception:** "Each hazard is separate, so I only need to survive the biggest." The stack shows the compound total larger than the parts.
- **First success:** opening the timeline and correctly naming which stage lands next.
- **Teaching order:** banner -> timeline -> stage detail -> one playbook -> damage ledger -> compound view -> squeeze.
- **Safe practice:** a practice run with a scripted campaign and cheap responses; the receipt says it is practice, and the real run's timeline stays one click away.

## Usability risks

- **The compound total looks like a sum** - prevention: the text line separates stage sum from amplification; recovery: the ledger lists each stage's contribution.
- **A playbook is assumed to prevent all damage** - prevention: show a protection estimate range; recovery: the ledger shows actual damage beside it.
- **The squeeze is missed under event noise** - prevention: a dedicated countdown and one alert; recovery: the dialog stays reachable after the window with the outcome recorded.
- **Trust risk: a damage number changes after the fact** - prevention: posts are marked estimates until settled, then the final is shown with a timestamp; recovery: the estimate is kept beside the settled figure.
- **A playbook is disabled with no visible reason** - prevention: it stays in the drawer with the lead-time reason and the remaining options beside it.
- **A stage's estimate is read as the settled loss** - prevention: the band and timestamp accompany every estimate; recovery: the ledger replaces it and keeps the estimate for comparison.

## Emotional experience and pacing

- **Before:** tense, cinematic readiness as the campaign banner appears.
- **During:** focused triage - which field, which playbook, which can wait.
- **After:** exhaustion with a clear ledger, or relief if the response held.
- **Peak and ending:** the squeeze decision is the peak; the recap is the ending. Remove helplessness: there is always at least one meaningful action, and a loss always names its stage.

## Juice and feedback moments

- **Campaign banner arrives** (level 2): it settles with the first stage date and a low weather tone; reduced motion: static banner; sound: distant thunder, opt-in.
- **Stage lands** (level 3, milestone - once per stage): the timeline row flips to past, the ledger posts and the stack grows by one segment; reduced motion: rows and numbers update in place; sound: one weather hit, opt-in.
- **Squeeze resolved** (level 3): the replant or accept choice closes the campaign card and the field settles to its final stand; reduced motion: final state; sound: one engine pass, opt-in.
- **Decision surfaces stay level 1:** the playbook drawer and squeeze inputs are calm while a choice is open.

## Open questions

- Is four stages readable in one timeline, or does the campaign need chapters?
- Should the compound factor be a number, a multiplier, or only the visual stack with its text line?
- How punishing should a missed squeeze be before it stops being teachable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The campaign timeline shows all scheduled stages, dates and magnitude bands.
- [ ] The damage view separates the sum of stages from compound amplification.
- [ ] Each playbook shows cost, crew, lead time and a protection estimate before commit.
- [ ] The replant squeeze previews seed, labour, window and expected stand.
- [ ] Unscheduled stages and unpublished values show honest unavailable states.
- [ ] A playbook, claim, replant or accept ends in an in-dialog receipt with the stage, response, cost and compound ledger line.
- [ ] The squeeze dialog preselects the field, uses a crop picker and a bounded unit-labelled seed-rate stepper defaulted to the normal rate, and shows the window countdown.
- [ ] A too-late playbook is a disabled option with its lead-time reason and the remaining options beside it.
- [ ] Unscheduled stages read "not scheduled", and damage estimates are marked until settled with a timestamp.
- [ ] The timeline table at 360 px has no horizontal overflow, the squeeze dialog is axe serious/critical clean, and the hazard stack has a text summary.
- [ ] A test names the behaviour: the compound view separates the sum of stages from the amplification.

## Core dependencies (out of scope)

- Campaign scheduling, stage magnitudes, the compound factor and replant economics are engine authority (`weather-compound-disasters.ts:47-259`; `emergency-response.ts:630-689`).
- Event and weather generation decide when a stage lands; the UI attributes and explains.
- Claims and settlement remain engine processes; the UI tracks status rather than deciding it.
