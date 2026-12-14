# Compound disaster campaign - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine ships scripted compound campaigns with a stage schedule, a hazard-count compound factor, incident playbooks with real costs and deadlines, and projected campaign/incident state, but the dashboard has no campaign banner, timeline, hazard stack, playbook drawer or squeeze dialog; the pieces surface only as generic alerts, raw specialist tool forms and a disconnected insurance claim.

## What the prompt asks for

- See the campaign coming: scheduled stages on a timeline with date bands, hazard names and magnitude bands, not a morning surprise.
- Watch it compound: overlapping hazards amplify through a compound factor, shown as one stacked loss with its parts rather than independent events.
- Respond with playbooks: scout, shelter, claim and replan entries that produce real actions and real costs.
- Survive the squeeze: the final stage leaves a time-bounded replant window with seed, labour and yield consequences previewed.
- Keep the record: every stage, response and loss in the journal so the season reads as a story with a receipt.
- Learn from it: the recap scores the response, not just the damage.
- Three modes: Guided campaign surfaces; Manual event/emergency forms; an AI cockpit with stages, magnitudes, compound inputs and playbook calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Campaign timeline with stages, dates and bands | no | partial | partial | `get_disaster_campaign` returns schedule, active stages, hazard count and compound factor (`src/farmbench/tools/registry/events.ts:191-239`), but only as a generated specialist form (`src/_astro/src/game/action-catalog.ts:1249-1265`) with raw output in the inbox (`src/_astro/src/components/play/inbox-card.tsx:132-156`) |
| Compound total separated from the sum of stages | no | no | no | The factor is `1 + 0.25` per extra hazard, capped at 2 (`src/farmbench/engine/events.ts:1451-1459`), applied to event losses (`events.ts:918-960`); no surface shows the parts or the amplification |
| Playbooks with protection, cost, crew and lead time | no | partial | no | Incidents expose remaining actions, deadline and daily loss (`src/farmbench/engine/observe-views.ts:1718-1735`), and playbooks carry labels and costs (`src/farmbench/engine/emergency-response.ts:40-156`), but the Guided catalog has no emergency action and the tool only shows action ids (`src/farmbench/tools/registry/emergency-response.ts:44-96`) |
| Stage detail: affected fields and expected damage range | no | no | no | Campaign events carry `affectedSystems` and severity (`src/farmbench/engine/events.ts:877-914`); no field-level damage range is projected |
| Claim filing with status tracking | partial | partial | no | The finance desk has a guided claim wizard (`src/_astro/src/components/game/finance-desk.tsx:505-521`) with hail/flood/frost/drought causes (`src/_astro/src/game/insurance-plan.ts:47-56`), but nothing links a campaign loss to it |
| Replant squeeze with window, seed, labour and stand comparison | no | partial | no | `replant_squeeze` is an incident kind with seed units and a yield factor (`src/farmbench/engine/emergency-response.ts:168-170`); the only replant button is the generic plant form (`src/_astro/src/components/game/field-stand-card.tsx:241-257`) |
| Damage ledger per stage and field | no | partial | no | Losses post to the ledger with event names (`src/farmbench/engine/events.ts:919-960`); the finance desk does not group them by campaign |
| Journal record of stage, response and loss | partial | partial | partial | Alerts and deadlines flow into the journal as generic lines (`src/_astro/src/components/game/journal-panel.tsx:50-61`); there is no campaign grouping or stage story |
| Recap scores the response | no | no | no | Incidents already carry `responseScore` (`src/farmbench/engine/observe-views.ts:1733-1735`), but `buildSeasonRecap` has no events section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty and unavailable states | no | n/a | n/a | No campaign surface owns one |
| Accessibility: timeline as table, hazard names with colour, tabular units | no | no | no | No timeline exists; the table primitives and reduced-motion support do (`src/_astro/src/styles/global.css:216-220`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The campaign is a data structure with no face.** `COMPOUND_DISASTER_CAMPAIGNS` defines named multi-step crises (`src/farmbench/engine/weather-compound-disasters.ts:37-213`), `compoundDisasterSchedule` resolves dates and severities (`weather-compound-disasters.ts:215-245`), and the observation already carries `campaignId`, `compoundFactor` and `activeHazardCount` (`src/farmbench/engine/observe.ts:2713-2715`), yet no component under `src/_astro/src` reads them.
- **The war-room feeling is absent.** There is no banner, no countdown, no stage rows, no `upcoming / active / past` chips and no per-stage hazard iconography.
- **The compound story is untold.** The player sees one number in the ledger after the fact, never `sum of stages` versus `compound amplification`, which is the exact misconception the lens flags.
- **Playbooks are invisible as plans.** `INCIDENT_PLAYBOOKS` knows each action's label and cost (`emergency-response.ts:40-156`), but the UI only receives action ids and cannot preview crew, lead time or protection.
- **The squeeze has no decision surface.** Replant economics exist in the engine, but the player gets a generic plant dialog with no window countdown, no seed/fuel quote and no keep-versus-replant comparison.
- **The claim is disconnected.** The hail/flood causes exist in the insurance wizard, but a campaign loss does not offer `File a claim` with the loss record attached.
- **No receipt, no lesson.** Losses are scattered ledger lines and the recap ignores the campaign, so a well-responded season and an ignored one end identically on screen.

## Proposed UX

- **Campaign banner** at the top of the weather strip while a campaign is armed: campaign name, next stage and a countdown (`Hail stage in 2 days`), amber-toned, never a siren. It expands into the campaign card; a `No campaign this year` line keeps the strip honest otherwise.
- **Campaign card / desk** with a **timeline table** (one row per stage: icon + hazard name, `day 142-143` date band, magnitude band as `medium 0.6-0.8`, state chip) that doubles as the accessible text version of any visual timeline. Rows are keyboard-focusable and open the stage detail.
- **Hazard stack** on the same card: one horizontal bar split by hazard label, plus a footer that reads `Stages add to $X · compound ×1.5 · posted $Y`. The tooltip never hides the factor; if only the factor is published, the UI shows `amplification ×1.5` and says the per-stage split is unavailable.
- **Playbook drawer** per stage: rows such as `Shelter the north herd - protects 40%, $1,200, 2 crew, needs 2 days` with a disabled state and the reason when lead time is gone (`Too late: hail lands tomorrow`). Each row opens a confirmation with cost, crew and the protection estimate as a range.
- **Squeeze dialog** at the `replant_squeeze` stage: window countdown, `seed 100 units · $X`, `fuel and crew $Y`, `expected stand after replant`, and a two-column `Keep the stand / Replant` comparison. `Accept the stand` records the decision even after the window closes.
- **Damage ledger** section in the campaign card: per stage, per field, with a `source` line into the journal. Unsettled posts are marked `estimate`; settled ones carry a timestamp.
- **Recap section** `The campaign`: stage-by-stage damage, the responses taken, the response score and one sentence of judgment (`You sheltered before the hail but missed the squeeze`).
- **Empty state:** `No campaign this year. The weather is ordinary - the timeline appears when a campaign is scheduled.` **Unavailable state:** an unscheduled stage row says `not scheduled`, never a guess.
- **Primary flow:** banner -> timeline -> stage detail -> one playbook confirmed -> watch the stage land and the ledger update -> squeeze keep-or-replant -> recap.

## Data and server needs

- Add a typed `CampaignView` to `TurnContext` or `DeskViews` (`src/_elysia/app/src/protocol.ts:931-962`, `1191-1219`) from the existing externalities block (`campaignId`, `compoundFactor`, `activeHazardCount`, `incidents` - `src/farmbench/engine/observe.ts:2713-2735`; built at `src/farmbench/engine/observe-views.ts:1689-1735`) plus `compoundDisasterSchedule` (`weather-compound-disasters.ts:215-245`).
- Publish the playbook catalog (labels, costs, deadline days, daily loss, replant constants) from `INCIDENT_PLAYBOOKS` (`emergency-response.ts:40-156`) so the drawer does not hard-code copy or prices.
- Add a per-stage, per-field loss projection or a campaign-grouped ledger read; ledger postings exist but are only free text (`events.ts:919-960`).
- Carry the replant quote (seed units, cost, expected stand) as preview details on the squeeze action so the comparison is engine-priced.
- Link the loss record to `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts:83-...`) and to the insurance claim wizard, passing the campaign id and field.
- Keep the AI cockpit projection to stage rows, factor inputs and tool/result pairs - no celebration, no mascots.

## Accessibility

- Timeline as a real table with caption and headers; the visual rail is decorative and hidden from assistive technology.
- Hazard colours always pair with name and icon; magnitude bands are ranges with units, not single points.
- Damage, cost and protection use tabular figures with `$` and units; estimates carry a text badge.
- Keyboard path: banner -> timeline row -> stage detail -> playbook row -> confirm; focus is trapped in the confirmation and returns to the row.
- Reduced motion: the stack settles without sweeping and the banner does not pulse.
- Plain-language tooltips on first use for `compound`, `band` and `squeeze`.

## Player mental model and learnability

- **Prerequisites:** storms damage crops, and a response takes time and money.
- **Likely misconception:** "Each hazard is separate, so I only need to survive the biggest." The stack shows the compound total is larger than the parts.
- **First success:** opening the timeline and correctly naming which stage is next.
- **Teaching order:** banner -> timeline -> stage detail -> one playbook -> damage ledger -> compound view -> squeeze.
- **Safe practice:** a practice session with a scripted campaign and cheap responses; practice is a server-side session flag (`SessionView.practice`, `src/_elysia/app/src/protocol.ts:580-586`).

## Usability risks

- **The compound total looks like a sum** - prevention: the footer separates stages from amplification; recovery: the ledger lists each contribution or says the split is unavailable.
- **A playbook is assumed to prevent all damage** - prevention: show a protection estimate range; recovery: the ledger shows actual damage beside it.
- **The squeeze is missed under event noise** - prevention: a dedicated countdown and one alert; recovery: the dialog stays reachable after the window with the outcome.
- **Trust risk: a damage number changes after the fact** - prevention: mark posts as estimates until settled, then show the final with a timestamp; recovery: the journal records both.

## Emotional experience and pacing

- **Before:** tense, cinematic readiness as the campaign banner appears.
- **During:** focused triage - which field, which playbook, which can wait.
- **After:** exhaustion with a clear ledger, or relief if the response held.
- **Peak and ending:** the squeeze is the peak; the recap is the ending. Remove helplessness: there must always be at least one meaningful action.

## Juice and feedback moments

- **Campaign banner arrives** (level 2): the banner settles with the first stage date and a low weather tone; reduced motion: static banner; sound: distant thunder, opt-in.
- **Stage lands** (level 3): the timeline row flips to past, the ledger posts and the stack grows one segment; reduced motion: rows and numbers update in place; sound: one weather hit, opt-in.
- **Squeeze resolved** (level 3): the choice closes the campaign card and the field settles to its final stand; reduced motion: final state; sound: one engine pass, opt-in.
- Confirmation and preview stay at level 1 (`src/_astro/src/game/juice.ts:8-22`).

## Open questions

- Is four stages readable in one timeline, or does the campaign need chapters?
- Should the compound factor be a number, a multiplier, or only the visual stack?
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

## Core dependencies (out of scope)

- Campaign scheduling, stage magnitudes, the compound factor and replant economics are engine authority (`src/farmbench/engine/weather-compound-disasters.ts`, `src/farmbench/engine/events.ts:1404-1459`).
- Event and weather generation decide when a stage lands; the UI attributes and explains.
- Claims and settlement remain engine processes; the UI tracks status rather than deciding it.
- A per-field, per-stage damage range needs an engine projection that does not exist yet.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The campaign is a data structure with no face.** `COMPOUND_DISASTER_CAMPAIGNS` defines named multi-step crises (`src/farmbench/engine/weather-compound-disasters.ts:37-213`), `compoundDisasterSchedule` resolves dates and severities (`weather-compound-disasters.ts:215-245`), and the observation already carries `campaignId`, `compoundFactor` and `activeHazardCount` (`src/farmbench/engine/observe.ts:2713-2715`), yet no component under `src/_astro/src` reads them.
  - **The war-room feeling is absent.** There is no banner, no countdown, no stage rows, no `upcoming / active / past` chips and no per-stage hazard iconography.
  - **The compound story is untold.** The player sees one number in the ledger after the fact, never `sum of stages` versus `compound amplification`, which is the exact misconception the lens flags.
  - **Playbooks are invisible as plans.** `INCIDENT_PLAYBOOKS` knows each action's label and cost (`emergency-response.ts:40-156`), but the UI only receives action ids and cannot preview crew, lead time or protection.
  - **The squeeze has no decision surface.** Replant economics exist in the engine, but the player gets a generic plant dialog with no window countdown, no seed/fuel quote and no keep-versus-replant comparison.
  - **The claim is disconnected.** The hail/flood causes exist in the insurance wizard, but a campaign loss does not offer `File a claim` with the loss record attached.
  - **No receipt, no lesson.** Losses are scattered ledger lines and the recap ignores the campaign, so a well-responded season and an ignored one end identically on screen.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
