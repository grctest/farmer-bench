# Cold-start machinery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/45-cold-start-machinery-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Equipment desk now carries a real "Cold watch" card: it reads each machine's published `coldStartRiskPct` into a Cold / Watch / Warm band with a numeric gauge, shows a freezing badge, a laid-up badge and a winter-diesel badge, gives tonight's low in °C, and offers Refuel and Lay up buttons with disabled reasons (`src/_astro/src/components/game/equipment-desk.tsx:379-403`, `:1121-1246`; `src/_elysia/app/src/protocol.ts:2283-2294`). A two-step Machine care wizard stages a machine and an operation with an estimate preview (`src/_astro/src/components/game/machine-care-wizard.tsx:14-98`). What is absent is the mitigation deal (cost with estimated risk reduction and what it does not fix), the risk reason, a morning start receipt, the wear explanation and a season repair budget.

## What the prompt asks for

- One Equipment desk view of fleet and cold: condition, fuel, job and freezing-season state.
- A per-machine cold-start risk with its reason drawn from fuel type, temperature and condition.
- Mitigations — warm, winter-blend refuel, park under cover, defer the job — each with cost and a labelled expected effect.
- Honest consequences: a failed start is a breakdown with a repair cost and a delayed work order; cold wear is visibly heavier.
- A season panel of repair spend, breakdowns, avoided starts and deferred jobs.
- A cold watch strip with tonight's low as a band, a freezing badge and at-risk machines by name.
- A machine care card with condition, fuel type/level, Low/Moderate/High risk and reason, plus mitigation buttons with costs.
- A mitigation dialog showing cost, risk before/after as an estimate, and what it does not fix before Confirm.
- A morning receipt on the card: started / struggled / down, condition delta, delayed order, with jump and repair verbs.
- Pickers grouped At risk / OK / In a job with disabled groups carrying reasons; bounded litres with a winter-blend default.
- Failure copy for flat battery, no free bay, deferred job with a closing window, and a machine with no fuel tank; refusals kept in the journal.
- Accessibility: °C with a band, icon + word risk, 44 px chips, 360 px no overflow, axe-clean, focus return.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fleet + freezing state on one desk | yes | partial | partial | Cold watch card and winter banner share the Equipment desk (`equipment-desk.tsx:1077-1119`, `:1121-1246`) |
| Tonight's low with a band | partial | no | no | A single `winterMinC` °C figure, no uncertainty band (`equipment-desk.tsx:1136-1140`) |
| Cold-start risk per machine | yes | partial | partial | Published risk percent and Cold/Watch/Warm band with gauge (`equipment-desk.tsx:1156-1182`, `:1239-1246`) |
| Risk reason (fuel, temperature, condition) | no | no | no | Only "engine's published figure; alert fires at 25%" (`equipment-desk.tsx:1132-1135`) |
| Fuel type / winter diesel badge | yes | partial | partial | Winter diesel badge, or "Winter diesel not published" (`equipment-desk.tsx:1189-1195`) |
| Bounded refuel with winter-blend default | partial | partial | no | Generic `refuel` litres field is bounded with quick values, no winter-blend default (`action-fields.ts:1069-1080`) |
| Warming / parking / deferring mitigations | no | partial | no | Machine care wizard lists engine operations generically (`machine-care-wizard.tsx:35-41`, `:142-155`) |
| Mitigation cost + estimated risk reduction | no | no | no | Wizard preview shows plan lines but no before/after risk or cost deal (`machine-care-wizard.tsx:73-96`) |
| Morning start receipt | no | no | no | No start result stage; generic receipt only (`action-dialog.tsx:1043-1082`) |
| Repair quote / delayed order | partial | partial | partial | Repair quote fields exist generically (parts, labour, total, downtime) (`equipment-desk.tsx:761-776`) |
| Cold wear explanation | no | no | no | Wear appears in filters only, with no cold-season multiplier story (`equipment-desk.tsx:59`, `:1404-1407`) |
| Season repair-spend budget | no | no | no | Equipment recap reports resale value, not repair spend (`season-recap.ts:1036-1040`) |
| Grouped machine picker with disabled reasons | partial | partial | no | Wizard lists machines with condition and out-of-service, but no At risk/OK/In job groups (`machine-care-wizard.tsx:104-130`) |
| Empty state | yes | no | no | "No machines at risk tonight. The cold watch still shows the low." (`equipment-desk.tsx:1142-1146`) |

## Gaps

- **Risk has no reason.** The card says the figure is the engine's and fires at 25%, but never says "summer diesel at -8 °C" or ties it to condition (`equipment-desk.tsx:1132-1135`).
- **No mitigation deal.** Refuel and Lay up open generic forms or a two-step wizard whose preview has plan lines but no cost, estimated before/after risk or what the action does not fix (`machine-care-wizard.tsx:73-96`).
- **No forecast band.** Tonight's low is a single °C value with no uncertainty (`equipment-desk.tsx:1136-1140`).
- **No winter-blend default.** The generic refuel field defaults to a plain bounded litre count with quick values, not a winter-blend shortfall (`action-fields.ts:1069-1080`).
- **No morning result.** There is no stage on the card that settles to started / struggled / down with condition delta and a delayed order (`equipment-desk.tsx:1121-1246`).
- **Wear is invisible.** The wear multiplier is only a filter key; no card explains that cold wear is heavier (`equipment-desk.tsx:59`, `:1404-1407`).
- **No season budget.** The equipment recap has no repair spend, avoided starts or deferred jobs (`season-recap.ts:1036-1040`).
- **Raw ids.** Cold-watch machine labels and the wizard print machine ids in monospace (`equipment-desk.tsx:1168`; `machine-care-wizard.tsx:116`).

## Proposed UX

- **Cold watch card as the home.** Keep the freezing badge, low °C, risk gauge and badges; add the risk reason as plain text ("summer diesel at -8 °C; worn starter") sourced from the engine, or "reason not published" when absent. Add a band to tonight's low (`equipment-desk.tsx:1121-1246`).
- **Machine care card.** Group machines as At risk / OK / In a job, with disabled groups showing why; keep condition, fuel type/level and risk chip together. Reuse the existing **Machine care wizard** as the entry point but extend its preview to a real deal (`machine-care-wizard.tsx:14-98`).
- **Mitigation dialog through the action dialog.** Reuse the **action dialog**: method select (winter blend, warm, covered bay), bounded litres with a winter-blend shortfall default, cost, risk before → after tagged estimate, and a line for what it does not fix (flat battery, worn starter). Confirm is disabled while pending so a mitigation cannot be charged twice (`action-dialog.tsx:115`, `:476-506`).
- **Defer flow.** A bounded new day inside the work window with the delay and the closing harvest window shown before Confirm; reuse the **plan queue** so the deferred order stays visible.
- **Morning receipt stage on the machine card.** Started / struggled / down, condition delta, delayed order, and jump or repair verbs; the receipt stays until dismissed and is linked from the **journal/inbox** (`action-dialog.tsx:1043-1082`).
- **Season panel.** Repair spend, breakdowns, avoided starts and deferred jobs in the equipment block of the **season recap** (`season-recap.ts:1036-1040`).
- **No covered bay / no fuel tank** cases render as honest unavailable states with the enabling action, never a fabricated Low risk (`game-ui.tsx:213`).
- **Reused building blocks:** the **action dialog** stages mitigation cost, estimated risk reduction and the morning receipt (`action-dialog.tsx:115`, `:1043-1082`); the existing **Machine care wizard** is the entry point (`machine-care-wizard.tsx:14-98`); the **schema-driven form** bounds litres with a unit and quick values (`schema-form.tsx:441-455`; `action-fields.ts:1069-1080`); **entity pickers** group at-risk and in-job machines with disabled reasons (`entity-options.ts:124-125`, `:127-136`); the **plan queue** holds deferred jobs; the **crew panel** shows operator availability; the **season recap** hosts the repair budget (`season-recap.ts:1036-1040`).

## Data and server needs

- A per-machine cold-start risk reason: fuel type, temperature and condition drivers, with a basis string; only `coldStartRiskPct` is published (`protocol.ts:2283-2294`).
- Tonight's low as a band with an estimate label, not a point value.
- Mitigation quote: cost, expected risk reduction as an estimate, and a "does not fix" list; warming method availability and covered-bay count.
- Morning start outcome: started / struggled / down, condition delta, cause and delayed order.
- Season counters for repair spend, breakdowns, avoided starts and deferred jobs.
- Redaction/privacy: operator identities stay behind the crew panel; show machine name, condition and risk. Replace id-bearing labels with names + metadata (`entity-options.ts:200`, `:450`).

## Accessibility

- Keyboard path: Equipment desk → cold watch → machine card → mitigation dialog → Confirm → receipt, with focus returned to the card; shared dialog traps focus and handles Escape (`action-dialog.tsx:264-285`).
- Temperatures use °C with tabular figures and a text band; risk is icon + word; the condition bar has a numeric readout.
- Reduced motion: condition bar snaps to its value and the receipt appears settled; no engine-sputter loop.
- Plain copy for winter blend, cold crank and wear multiplier on first use; chip accessible names include word and reason.
- At 360 px the cold-watch strip wraps text under the temperature, machine tiles stack with no horizontal overflow, chips are at least 44 px tall, axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** engines need fuel, batteries and maintenance; cold makes starting harder.
- **Likely misconception:** "A machine either works or is broken." The condition bar, fuel type and risk reason teach that reliability is a budget cold accelerates.
- **First success:** refuelling one machine before a hard freeze and seeing it start while an untreated one struggles.
- **Teaching order:** cold watch → fuel type → risk and reason → mitigation → breakdown receipt → wear.
- **Safe practice:** a practice freeze where mitigation costs nothing and the lesson is the morning result.

## Usability risks

- **Forecast low read as exact** - prevention: band and estimate label every night; recovery: morning result.
- **Risk reduction read as a guarantee** - prevention: "lowers the chance", never "prevents"; recovery: honest morning receipt.
- **Breakdown blamed on age** - prevention: receipt names fuel, battery and temperature plus the wear line; recovery: service history.
- **Deferral looks free** - prevention: dialog shows delay and window it may miss; recovery: work-order schedule.
- **No fuel tank read as low risk** - prevention: "risk unavailable" with reason; recovery: card names missing data.
- **Trust risk: published percent looks measured** - prevention: label it the engine's figure with its alert threshold; recovery: risk history on the card.
- **Mitigation charged twice** - prevention: Confirm disables while pending and the card shows the applied mitigation; recovery: receipt linked from journal, charge not repeated.

## Emotional experience and pacing

- **Before:** responsible worry as the first freeze appears.
- **During:** absorbed triage — which machine, which mitigation, which job can wait.
- **After:** satisfaction on a clean morning start; a fair, explained sting when one does not.
- **Peak and ending:** the morning start result across the fleet; the season repair total. Remove cheap drama — no sputter loop, no random failure without a stated cause.

## Juice and feedback moments

- **Cold watch turns freezing** (level 1): badge appears with text label and machine count; reduced motion: static; sound: none.
- **Morning start result** (level 2): tiles settle to started or down in fleet order; reduced motion: all at once; sound: one crank-and-catch, opt-in.
- **Mitigation pays off** (level 2): risk chip steps down and receipt shows "started - risk reduced"; reduced motion: final chip; sound: none.

## Open questions

- Is risk clearer as a word, a percentage or both?
- Should the player ever gamble a start without mitigation, and how is that framed?
- How much fleet detail is fun before it becomes a spreadsheet?
- Is the wear multiplier teachable without a service-history screen?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Cold watch shows freezing state and night low with a band and an estimate label.
- [ ] Each machine shows fuel type, condition and a cold-start risk with its reason.
- [ ] Mitigation shows cost and estimated risk reduction before Confirm; morning result is honest.
- [ ] A cold-season breakdown posts a receipt with its cause and delayed work order.
- [ ] A machine without usable data shows an honest unavailable risk, never a fabricated low.
- [ ] Mitigation dialog shows cost and estimated risk reduction and the morning result ends in a receipt.
- [ ] Litres are bounded with a unit chip and sensible default; temperatures carry °C and a band.
- [ ] Machine options are grouped with disabled reasons; no default is a machine already in a job.
- [ ] Cold watch and mitigation dialog have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: refuelling lowers estimated risk, a failed start posts a receipt with cause and delayed order, and a mitigation cannot be charged twice.

## Core dependencies (out of scope)

- Freezing detection, cold-start risk, upset magnitude and the cold wear multiplier are engine calibration; the UI displays them and never recomputes them.
- Whether cold risk converts to breakdowns and whether the cold path is wired into the season are engine behaviour; the UI reports settled outcomes.
- Fuel pricing, repair quotes and work-order scheduling are engine systems.
- Forecast temperatures come from the weather engine; the UI always shows the band, never a false precise low.
