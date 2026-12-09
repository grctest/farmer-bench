# Milking parlor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-12-milking-parlor.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - milk collection, treatment and dairy management are reachable, but there is no parlor session, per-cow health view, tank gauge or hold list.

## What the prompt asks for

- Make milking a rhythmic daily ritual with a clear start, a readable session and a satisfying summary.
- Make herd health visible per cow: milk, SCC, components, mastitis flags and withdrawal holds.
- Protect milk quality: a treated cow is held back, a full tank stops milking, and discarded milk has a visible cost.
- Teach the 2x versus 3x trade-off between mastitis risk and labour time.
- Keep parlor condition, service, breakdown, repair and winter lay-up in the same flow.
- Keep every session and hold traceable in records.
- Provide a parlor dashboard, session summary, cow detail drawer, herd-health strip, shop compare and milking/treatment/discard logs.
- Support crew milking duty, a standing schedule and a robotic-milker handoff, with each automated session reviewable in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Start a milking session | partial | yes | no | "Collect products" maps to `manage_livestock action=collect` (`action-catalog.ts:212-220`); no parlor readiness or cow queue |
| Cow selection / cadence | no | partial | no | Cadence and milking settings live inside the `manage_livestock` action set; no dedicated control |
| Per-cow milk, SCC, components | no | no | no | Herds project as id/species/head only (`view-model.ts:90-104`); `milk_test` output is inbox text (`observability.ts:1528`) |
| Withdrawal hold list | no | partial | no | `WITHDRAWAL_ACTIVE` is only explained after a failed sale (`language.ts:25`); no hold list |
| Tank gauge and temperature | no | partial | no | `manage_dairy action=get_dairy_status` is a read-only tool result in the inbox; holdings show tank condition only |
| Mastitis alert and treat path | partial | partial | no | "Treat a herd" exists; a mastitis alert is a generic engine alert |
| 2x / 3x trade-off preview | no | no | no | No risk/time comparison is rendered anywhere |
| Session summary | partial | partial | no | Generic last-turn card (`PlayScreen.tsx:624-665`) and local journal |
| Parlor condition / repair / lay-up | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`); repair and lay-up are separate tool forms |
| Records of sessions, treatments, dumps | partial | partial | no | Generic entity records (`records.ts:135`); no milking log |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No parlor surface at all.** The six stalls, waiting queue, vacuum, liner hours and session timer exist in engine state (`get_machinery_status` exposes `parlorStalls`, `parlorSessionCows`, `linerHours`, `vacuumKpa`) but no dashboard renders them.
- **Per-cow state is invisible.** Milk, SCC, components, mastitis history and withdrawal countdown are not in `TurnContext.herds`; the player can only read a text dump through `milk_test` or herd status in the inbox.
- **No hold protection UX.** A treated cow's milk is dumped by the engine, but the player never sees which cow is held, for how long, or what the discarded litres cost.
- **No tank coordination.** There is no gauge, headroom indicator, or "arrange pickup or dump" block before milking.
- **`manage_dairy` is a raw form.** It has no declared schema, so Manual renders a key/value or JSON editor (`schema-form.tsx:856-877`) with actions only described in prose.
- **No cadence decision.** The mastitis-risk and labour-time consequence of 3x is not previewed.
- **AI review is absent.** The cockpit streams logs; per-cow results and holds are not inspectable.

## Proposed UX

- **Parlor dashboard** on the farm board when a parlor is owned: six stall tiles, the waiting herd queue, per-cow rows (litres, SCC, components), a tank gauge with temperature, and a session timer.
- **Start milking** card: cows due, stalls free, tank headroom, cows on hold, and a single Start button. Cadence toggle (2x/3x) with a risk/time preview line.
- **Session view:** stall-by-stall progress with a text status per stall; a high-SCC cow gets a flag, not a stall.
- **Session summary:** cows milked, litres, average SCC, cows held, milk discarded, operator hours, tank temperature, and a "what changed" list.
- **Cow detail drawer:** stage, days in milk, last SCC, mastitis history, treatment state, withdrawal countdown, hold badge.
- **Herd-health strip:** fresh / sick / treated / dry counts, each clickable.
- **Tank widget** with a pickup/dump next step when full, and a **mastitis alert card** with a Treat action.
- **Primary flow:** card shows cows due and holds -> Start -> live stalls -> summary -> treat a flagged cow or schedule the next session.

## Data and server needs

- Add per-cow dairy state (milk, SCC, components, mastitis flags, withdrawal days, saleBlocked) to a `HerdDetailView` in `protocol.ts`, or promote the `milk_test` payload into `TurnContext`.
- Add parlor fields from `get_machinery_status` (`parlorStalls`, `vacuumKpa`, `linerHours`, `parlorSessionCows`) to the machinery projection (`observation.ts:83`).
- Add tank temperature, volume, capacity, dump share and grade to the dairy card projection.
- Give `manage_dairy` a declared schema (or a UI adapter) so actions such as `cool_tank`, `service_cooler`, `treat_mastitis` and `get_dairy_status` render as labelled choices.
- Record sessions, treatments and discarded milk as typed records for the log.
- Surface typed preview details for collection (litres, SCC, tank headroom, operator hours).

## Accessibility

- Start is the only primary action; the cow list is a table with row checkboxes; the summary is reachable without leaving the session.
- Mastitis and hold states use icon + text + colour.
- Reduced motion stops stall animations and meter tweening.
- Numbers show litres, %, days and money with clear units; SCC has a "lower is better" tooltip.
- The session timer is not the only progress cue; each stall has a text status.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Cows on withdrawal are visibly excluded from the tank with a reason and a countdown.
- [ ] The cadence choice shows its mastitis-risk and time trade-off before confirming.
- [ ] A full tank blocks the session with a pickup/dump next step.
- [ ] The session summary reconciles litres, SCC, held cows and tank temperature.
- [ ] Every session posts to the journal and records log.
- [ ] A broken parlor shows downtime and repair options and never silently completes a milking.
- [ ] Retrying a failed session does not double-post milk or money.

## Core dependencies (out of scope)

- The exact per-cow milk curve, SCC response, mastitis rates, component math and tank-cooling physics are engine-owned; the UI displays their outcomes.
- Stall count and throughput limits must come from the engine; the UI must not promise capacity the simulation does not enforce.
- Vacuum/liner calibration exists only if the engine consumes it; otherwise the settings panel shows read-only status.
- Repair quotes, downtime, auction fees and depreciation are engine economics.
