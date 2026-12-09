# The herd-work-day farmer

## Verdict
**Playable with manual fallback.** Herd-work sessions now appear in the Records directory and become a session picker, so weigh, drench and trim can be addressed from Manual. Guided still has no muster-day workspace, and the `manage_herd_work` More Tools dialog exposes no action or session fields. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Read sessions, drench resistance, fridge temperature/excursions, vaccine efficacy, weights, body condition and drench history.
- Book a muster session (hoof trim, weigh, drench) for a herd and day.
- Work the session: weigh to learn true condition, drench only on FEC direction with the right product, trim hooves.
- Protect the cold chain (power/generator) so vaccination stays effective; follow up with condition tracking, welfare and feed reads.
- Reconcile session, drench, treatment, power and follow-up costs against weight, condition, mortality, withdrawal-blocked sales and NAV; repeat next cycle.

## Required actions
- Sessions: `manage_herd_work action=status|schedule|weigh|drench|trim|hoof_trim`.
- Reads: `get_herd_status`, `get_welfare_report`, `track_condition mode=start|stop`.
- Health: `husbandry_task task=vaccinate`, `run_herd_diagnostic`.
- Follow-up: `manage_livestock action=inspect|reserves|feed`.
- Clock: `end_phase`, `advance_one_day` (Night warms the fridge and advances herd work).

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Session status (`manage_herd_work action=status`) | More tools specialist; no fields | Yes: action text/enum, sessions in Inbox | Partial: model only, no brief | No session list or next-session hint in Guided |
| Book session (`action=schedule`) | More tools specialist; no fields | Yes: herd picker, kind, day | Partial | No booking calendar or price preview |
| Weigh (`action=weigh`) | More tools specialist; no fields | Yes: session picker | Partial | No weight/condition summary in Guided |
| Drench (`action=drench`) | More tools specialist; no fields | Yes: session picker, product, FEC fields | Partial | No resistance or withdrawal guidance |
| Trim (`action=trim|hoof_trim`) | More tools specialist; no fields | Yes: session picker | Partial | No Guided action |
| Herd status (`get_herd_status`) | Button "Check a herd" | Yes | Partial | No weight/condition/drench summary in the Guided card |
| Welfare report (`get_welfare_report`) | More tools read | Yes: Inbox text | Partial | Not surfaced in Guided |
| Condition tracking (`track_condition`) | More tools specialist | Yes: start/stop form | Partial | No trend card |
| Vaccinate (`husbandry_task task=vaccinate`) | More tools specialist | Yes: union form | Partial | No vaccine-efficacy readout beside it |
| Feed/inspect (`manage_livestock action=feed|inspect`) | Feed button only (target herd; no feed fields) | Yes | Partial | Guided feed dialog cannot specify product or quantity |
| Cold chain / fridge | No | No dedicated tool (power tools only) | Partial | No fridge temperature or excursion view |

## Critical gaps
- **The session-id blocker is fixed; the workspace is not.** Herd-work sessions live under `extendedSystems.herdWork.sessions` (`src/farmbench/engine/herd-work.ts:75-83`), so the Records walker publishes them as `session` records (`src/_elysia/app/src/sessions/records.ts:135-184`) and `sessionId` becomes a picker (`src/_astro/src/game/entity-options.ts:69-94`). But Guided has no muster card: `manage_herd_work` appears only through the specialist fallback (`src/_astro/src/game/action-catalog.ts:624-640`), and with no required argument group its dialog renders no action or session field (`action-catalog.ts:544-561`; `src/_astro/src/components/game/action-dialog.tsx:104-117`).
- **No cold-chain visibility.** Fridge temperature and excursions are persisted in herd-work state (`herd-work.ts:80-81`) and feed vaccine efficacy, but no surface displays them, and there is no `manage_fridge` action in the registry.
- **No decision support for drench.** FEC, days since FEC, resistance and withdrawal are not summarized before the player chooses a product; the fields are raw inputs.
- **Guided feed/treat forms are bare.** Only the herd target is rendered; product and quantity fields are not shown (`action-catalog.ts:544-561`).
- **The AI cockpit cannot be briefed** with the mustering strategy; it is a generic job launcher with model/seed/days fields (`src/_astro/src/islands/AIScreen.tsx`).
- **No ruleset or opening scenario.** New Farm now accepts seed, blind seed and horizon (`src/_astro/src/islands/GameScreen.tsx:542-569`), but no ruleset/scenario selection (`src/_elysia/app/src/protocol.ts:516-533`).

## Recommended UX
- Add a **Herd work** card: upcoming sessions, due/overdue chips, resistance meter, vaccine efficacy/fridge temperature, and buttons schedule / weigh / drench / trim.
- Use the session entity picker (id, herd, kind, day) everywhere `sessionId` is accepted, and make the Guided dialog render an action selector plus the fields for that action.
- Pre-fill drench from the selected session: derived FEC, recommended product class, withdrawal ticks, and a confirm step that shows the residue-tested products the treatment gates.
- Show a cold-chain badge with power state and an enabling action (`refuel_generator`, `report_grid_outage`) when the fridge warms.
- Add a condition-trend sparkline and welfare summary to the Guided herd card, and a strategy-brief field to AI cockpit jobs.

## Priority
P0: herd-work card and weigh/drench flows. P1: cold-chain visibility and drench decision support. P2: condition trends and AI brief.

## Acceptance script
1. Start a Guided farm with a herd. Confirm there is no herd-work chore and that `manage_herd_work` appears only in More Tools with an empty dialog.
2. Switch to Manual, search `manage_herd_work`, choose action `schedule`, pick the herd and kind `weigh`, submit; confirm a session id is returned and appears in Records.
3. Choose action `status` to see the session, then choose action `weigh` and confirm the `sessionId` field is a picker.
4. Submit the weigh session and confirm the herd average weight updates.
5. Schedule a drench, choose a product, submit with a FEC value, and confirm withdrawal ticks appear and a sale is blocked during withdrawal.
6. Confirm `get_welfare_report` output shows in the Inbox but not in Guided.
7. Cut grid power (or observe an outage) and confirm there is no fridge-temperature or vaccine-efficacy display to act on.
8. Confirm the AI cockpit has no strategy-brief input.

## Core dependencies (out of scope)
- There is no public `manage_fridge` action in the current registry; fridge/power management would need core work if direct control is required.
- Opening-scenario/ruleset selection is not available in human modes; fixed-seed entry now exists in New Farm.

## Post-pass update
- **What changed since the first pass:** The Records directory publishes state ids (`src/_elysia/app/src/sessions/records.ts:135-184`), including herd-work sessions, and entity mapping turns `sessionId` into a picker (`src/_astro/src/game/entity-options.ts:69-94`). Entity-key fields with no records now render as hinted text rather than disappearing (`src/_astro/src/components/forms/schema-form.tsx:732-754`). More Tools indexes every available tool, Shop/Records are reachable, the Crew panel exists, and New Farm accepts seed/horizon (`src/_astro/src/islands/GameScreen.tsx:606-629, 542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no muster-day card or session list in Guided; specialist dialogs collect no action/session fields; no cold-chain or drench decision display; Guided feed form lacks product/quantity; AI has no strategy brief; no opening-scenario selector.
  - Core dependencies: no `manage_fridge` action, so direct fridge/power control would need core work; HW-01/HW-02 remain open core findings (schedule posts cost without a queued activation path; caller skill is ignored but not echoed).
