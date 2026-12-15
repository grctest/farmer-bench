# Farm owner - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-01-farm-owner.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the owner is a real worker row with a 12 h day ring, a span badge, an unpaid payroll line and an owner-hours gate on work orders, but there is no top-bar day budget, no assign-yourself flow with an hours preview, no certification-exemption explanation, no owner wellbeing read beyond fatigue, and the span refusal has neither copy nor recovery.

## What the prompt asks for

- The owner as a real worker: always on the crew, never hired or fired, never paid, with hours and fatigue that run out; the daily budget is taught as a 12-hour cap, fatigue rising with hours, overtime tracked but unpaid.
- Supervision first-class (a span of control that limits direct reports), the owner's certification exemption shown clearly without leaking to hired staff, and honest books on an owner-only farm where labour is real but its cash cost is zero.
- Guided Farm: the owner card pinned first in the crew panel, a day-budget ring in the top bar, suggestion cards, journal and inbox; Manual: `Crew` panel -> Owner detail, `More Tools` -> `Labour` for hire, delegate, verify, autonomy, coach and warn, and a payroll view; AI cockpit: a `Crew` job view listing the owner's hours, assignments, delegations and reviews.
- Core loop: read the card, take or delegate an assignment, confirm with an hours preview, run the day, review in the evening. Actions: assign yourself, delegate work, verify task, hire worker, set autonomy policy, coach/warn, view span.
- Forms: worker picker grouped by availability with the reason on each disabled row, wage bounded by the posted band, shift a 1-12 h stepper defaulting to 8, hours preview bounded by the cap before confirm, never a typed worker id.
- Owner card: avatar, `Owner - unpaid`, `7 / 12 h` ring, fatigue band, current task, span `4 / 10`, direct reports; day planner with `Take`, `Delegate`, `Queue`; delegation board; payroll table with an owner row reading `0¢ - owner's own labour is unpaid`; availability list with `Reassign`; owner detail tabs.
- Warnings: over 8 hours, at 12 hours, span nearly full, unavailable worker, overtime band; never hide unpaid overtime or an injury that changed the plan.
- Confirm block: hours this task, hours left after, fatigue before -> after, who else could take it, `No cash moves - your hours are unpaid`; in-dialog receipt with `Do another` and `Done`; failure recovery for cap, span, injured worker, self-supervision and missing certification, with a refusal changing no hours.
- Accessibility: keyboard path, labelled ring, text + icons, units, span as a real list, reduced motion, tooltips for span/overtime/unpriced labour, 360 px reflow, axe clean.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Owner always on the crew, never hired/fired | yes | yes | partial | The owner row is prepended to the workers array (`observation.ts:4607-4646`, `5150`); hiring the reserved id is refused (`labor.ts:326-333`); the org invariants require exactly one owner (`delegation.ts:145-152`) |
| Owner card with ring, band, span and reports | partial | partial | no | `OwnerDayCard` shows used/cap/left, sustainable hours, workload band, ring, text equivalent and owner orders (`people-desk.tsx:708-795`); the worker card shows span `n / m` (`people-desk.tsx:353-357`) and the crew panel a compact owner line (`workforce-panel.tsx:67-80`); no current task and no report names |
| Day-budget ring in the top bar | no | no | no | The ring renders only inside the People desk (`people-desk.tsx:344, 771`); the top bar has no owner hours slice |
| 12-hour cap and overtime band enforced | partial | partial | no | `OWNER_OPERATOR_BANDS` reads the 12 h cap from `labour.json:25` (`labor.ts:514-517`); work-order activation refuses `OWNER_HOURS_EXCEEDED` (`registry-work-order-activation.ts:301-313`); the ring shows the cap and overtime as `unpaid` (`people-desk.tsx:347-352`) |
| Fatigue rises with hours and is readable | partial | partial | no | Owner fatigue and workload band are shown (`people-desk.tsx:339-345, 747-751`); stress, sleep debt, wellbeing band and rest-day recommendation are published but never rendered (`observation.ts:4636-4646`) |
| Span of control with cap and report list | partial | partial | no | `4 / 10` badge (`people-desk.tsx:353-357`; `workforce-panel.tsx:77-78`); owner span is 10 (`delegation.ts:35-36`); no direct-report names (the readiness row carries only a count, `observation.ts:4633-4635`); `SPAN_EXCEEDED` has no plain-language copy (`delegation.ts:251`; `language.ts` has no entry) |
| Certification exemption explained, not leaked | no | no | no | The owner is exempt from hired-hand certs and specialties but not fatigue or road distance (`scheduler/index.ts:289-316`); a hire cannot declare certifications (`labor.ts:505-519`); nothing in the UI says either |
| Assign yourself / delegate with preview | partial | partial | no | The owner appears in the worker picker with availability grouping (`entity-options.ts:70-120`); the guided task wizard offers every worker including the owner (`people-desk.tsx:1523-1536`; `worker-task-wizard.tsx:47-49`), yet `assign_task` only finds hired workers (`registry/labor.ts:1166-1181`); no hours-before/after preview |
| Day planner with `Take` / `Delegate` / `Queue` | no | no | no | No planner exists; owner work is taken through work-order operator fields and the owner-orders list (`people-desk.tsx:780-791`) |
| Owner detail tabs (Overview, Tasks, Delegation, Certs, Hours, History) | no | no | no | Cards only, no per-worker detail page (`people-desk.tsx:1425-1939`) |
| Payroll row `0¢ - owner's own labour is unpaid` | yes | yes | - | `people-desk.tsx:1099-1115`; the payroll board sorts the owner first and flags `owner` (`crew-plan.ts:697-737`) |
| Overtime tracked, unpaid, visible | partial | partial | no | Badge `Overtime N h · unpaid for the owner` (`people-desk.tsx:347-352`) and `h unpaid` in payroll (`people-desk.tsx:1117-1124`); no fatigue cost or hours-after preview |
| Availability list with `Reassign` | partial | partial | no | Coverage gaps with a suggested response (`people-desk.tsx:679-706`) and reassignment hints for open tasks (`1851-1888`); the gap row has no `Reassign` verb |
| Warnings (over 8 h, at 12 h, span full, worker unavailable) | partial | no | no | Overtime badge only; no cap or span warning, no "worker unavailable" notice on the owner card |
| Refusals with recovery | partial | partial | no | `OWNER_HOURS_EXCEEDED` carries `enablingTool: end_day` (`registry-work-order-activation.ts:301-313`); the owner's `OPERATOR_EXHAUSTED` carries no enabling tool (`:288-300`) and `rest_worker` only targets hired hands (`registry/labor.ts:838-857`); no owner copy in `language.ts` |
| Empty state | yes | yes | - | `No hired workers. You are the whole crew...` (`workforce-panel.tsx:81-85`); `No workers are employed yet.` (`people-desk.tsx:1598-1601`) |
| Off-farm work shares the owner-hour budget | partial | partial | no | Side-income card with custom work (`people-desk.tsx:797-895`) and the note that off-farm wages, custom work and chores draw from one budget (`people-desk.tsx:772-777`); the ring does not include the off-farm split |
| AI cockpit owner view | no | no | no | The owner slice is published (`observe.ts:4672-4685`) but `get_owner_status` falls into the `other` trace domain (`decision-trace.ts:91-100`), and the panel shows counts and errors only (`decision-trace-panel.tsx:295-380`) |
| Keyboard path, labelled ring, units | partial | partial | no | The ring has a text equivalent (`people-desk.tsx:772-777`); spans and hours use text; tables sit in `overflow-auto` wrappers (`people-desk.tsx:1067, 1603`); no axe or 360 px evidence in source |

## Gaps

- **The day budget lives on one card.** The 12 h ring exists only in `OwnerDayCard` (`people-desk.tsx:708-795`), so the player cannot see hours draining while working the map, fields or market.
- **Owner wellbeing is mostly unpublished in the UI.** `stress`, `sleepDebt`, `wellbeingBand` and `restDayRecommended` reach the owner worker row (`observation.ts:4636-4646`) but no component reads them; only fatigue and the band show.
- **The certification exemption is invisible.** The engine exempts the owner (`scheduler/index.ts:289-316`) and forbids declaring certs at hire (`labor.ts:505-519`), yet neither the owner card nor the hire form explains it.
- **Span has a number but no story.** The badge shows `4 / 10`, but direct report names are dropped (`observation.ts:4633-4635`), and a full span refusal reads as a raw code because `SPAN_EXCEEDED` has no copy (`delegation.ts:251`; `language.ts:377-391`).
- **The owner is offered where they cannot act.** The guided task wizard lists the owner as a worker (`worker-task-wizard.tsx:47-49`), but `assign_task` searches only hired workers (`registry/labor.ts:1166-1181`), so the choice ends in `UNKNOWN_WORKER`.
- **No hours preview before taking work.** `ownerHoursAfterBinding` exists (`capacity.ts:588-599`) but the work-order form shows no projected hours or fatigue.
- **The owner's exhaustion has no recovery path.** `OPERATOR_EXHAUSTED` for the owner returns no enabling tool (`registry-work-order-activation.ts:288-300`) and `rest_worker` cannot target the owner (`registry/labor.ts:838-857`); the only recovery is ending the day.
- **No cap warning at 8 or 12 hours.** The overtime badge appears after the fact; there is no "2 h left" or "cap reached" message on the card.
- **The overtime band has no cost preview.** `ownerOvertimeMultiplier` is published (`capacity.ts:567-585`) but the UI shows no projected fatigue or unpaid-hours line before commitment.
- **No planner, no detail tabs, no owner task list** beyond owner-bound work orders (`people-desk.tsx:780-791`).
- **The AI trace cannot show owner decisions** (`decision-trace.ts:91-100`).

## Proposed UX

- **Owner strip** pinned at the top of the People desk and mirrored as a compact top-bar chip: `You · 7/12 h ▓▓▓░ · Fatigue tired · Span 4/10`. It opens the owner card. The ring is the same `DayRingGauge` already used (`people-desk.tsx:220-257`), with the 12 h cap and the 10 h sustainable tick.
- **Owner card** (first in the crew panel):
  - Header `Owner (you) · unpaid · always on the crew`, with no Fire or Hire verb.
  - **Day**: ring, `7 of 12 h`, `5 h left`, `sustainable 10 h`, overtime band `1 h tracked, unpaid` in a distinct tone.
  - **Wellbeing**: fatigue number and band, stress, sleep debt and the wellbeing band with `A rest day is recommended` when the engine says so.
  - **Supervision**: `Span 4 of 10` with the direct report names as a real list, each linking to that worker.
  - **Certifications**: `You may drive and spray without hired-hand certificates. Hired workers may not.` with a glossary link.
  - **Work**: the owner-bound orders and a `Take work` button that opens the work-order form with the owner preselected.
- **Take-work preview**: `4 h this task · 11 h of 12 after · Fatigue tired -> overloaded · No cash moves - your hours are unpaid · Dana could take it instead` with `Take it`, `Delegate`, `Queue`.
- **Overtime band** at the cap: `You are at 12 h. Overtime is tracked but unpaid and raises fatigue.` with `Stop for today` and `Delegate the rest`.
- **Span-full state**: `Span full (10 of 10). Queue with a foreman or release a report.` beside a disabled Delegate button, with the report list one click away.
- **Payroll row**: `0¢ - owner's own labour is unpaid` stays, with a `Why?` note that owner hours are real labour but no wage expense.
- **Primary flow**: the top-bar chip shows hours draining -> open the owner card -> take a work order with an hours/fatigue preview -> the ring fills -> at 8 h a fatigue note, at 12 h the overtime band with `Delegate` -> the evening review clears verified tasks and payroll shows the unpaid owner row.

## Data and server needs

- Project the owner slice into the game shell so a top-bar ring can read hours, cap and span without opening the People desk (`observe.ts:4672-4685`; `observation.ts:4607-4646`).
- Publish direct-report names for the owner, not only a count (`observe-views.ts:4594-4784` has the org chart; `observation.ts:4633-4635` carries only the count).
- Project `ownerHoursAfterBinding` and the fatigue-after estimate as a preview (`capacity.ts:588-599`).
- Add `stress`, `sleepDebt`, `wellbeingBand` and `restDayRecommended` to the owner card (already in `ownerWorker`, `observation.ts:4636-4646`).
- Add plain copy for `SPAN_EXCEEDED`, `OWNER_HOURS_EXCEEDED`, `OPERATOR_EXHAUSTED` (owner) and `WORKER_ID_RESERVED` (`language.ts`).
- Give the owner's exhaustion a recovery tool (end day or a scheduled rest) or state `End the day` as the next action (`registry-work-order-activation.ts:288-300`).
- Add a `workers` domain for owner and delegation tools in the AI trace (`decision-trace.ts:91-100`).
- Split the off-farm hours from farm hours in the ring's detail, or show both in the side-income card (`people-desk.tsx:772-777, 797-895`).

## Accessibility

- The ring has an accessible name matching its visible value (`7 of 12 hours, 5 left`), never a bare percentage (`people-desk.tsx:220-257`).
- Hours, fatigue and span use text and icons, not colour; the overtime band adds a word, not just a red ring.
- Units everywhere: `h`, `¢/h`, `¢`; tabular figures on the ring text and payroll.
- The span list is a real `<ul>` with a count in the heading.
- Keyboard path: top-bar chip -> owner card -> Take/Delegate -> review -> confirm, with focus return and Escape plus discard guard (`action-dialog.tsx:215-235`).
- Reduced motion: the ring jumps to its value with no sweep.
- At 360 px the payroll and availability tables reflow to cards (today they scroll inside `overflow-auto`, `people-desk.tsx:1067, 1603`); `Take`, `Delegate` and `Queue` keep 44 px targets.
- Tooltips explain span of control, overtime band and unpriced labour, and each has a glossary entry (`glossary.ts:608-621`).
- Axe serious/critical clean on the owner strip and the take-work dialog.

## Player mental model and learnability

- **Prerequisites:** work takes hours and the crew panel is where tasks are assigned.
- **Likely misconception:** the owner is free, so the owner should do everything. Owner hours are free in cash but capped at 12, and fatigue plus the span limit what one person can carry.
- **First success:** take one work order as the owner, watch the ring fill, then delegate the next and see a hired worker's hours move instead.
- **Teaching order:** the day ring and hours, taking a task, the 12 h cap and fatigue, the first hire, delegation and span.
- **Safe practice:** the tutorial day has a few small chores and no wage cost, so taking and delegating can be tried cheaply.

## Usability risks

- **Overbooking past 12 hours** - prevention: the ring shows hours left and the overtime band warns at the cap; recovery: `Delegate` or `Stop for today`.
- **Expecting a wage expense for owner labour** - prevention: the payroll row says `0¢ - owner's own labour is unpaid`; recovery: the `Why?` note explains that no cash moved.
- **Delegating past the span** - prevention: `10 / 10` on the owner card; recovery: `Queue with a foreman` or `Release a report`, with copy for `SPAN_EXCEEDED`.
- **Choosing the owner in the guided task wizard and being refused** - prevention: the owner is marked `field work only` there or is removed; recovery: the refusal names the owner's real work path.
- **Overtime hours read as settled pay** - prevention: the preview labels overtime `estimate - unpaid for the owner` and shows fatigue after; recovery: the evening ledger posts the settled hours.
- **A missing wellbeing value read as fine** - prevention: absent values show `Not published`; recovery: the `get_owner_status` action reads the full status.

## Emotional experience and pacing

- **Before:** ownership and energy at the start of a day.
- **During:** the day ticking away, with a real choice between hands-on work and supervision.
- **After:** satisfaction when the evening review clears; honesty when overtime cost fatigue.
- **Peak and ending:** the evening review is the ending. Remove the feeling that the owner is a free worker.

## Juice and feedback moments

- **Task completed** (level 1): the day ring advances and the journal line posts; reduced motion: instant ring; sound: none.
- **12-hour cap reached** (level 1): the ring turns to the overtime band with a plain fatigue note; reduced motion: same; sound: none.
- **First hire** (level 2): the worker card joins the crew list and the span count updates; reduced motion: instant card; sound: none.

## Open questions

- Does the 12-hour cap feel like a fair day or an arbitrary wall?
- Should fatigue be a band only, or also a projected hours penalty?
- Is the unpaid-owner payroll row clear without an accounting lesson?

## Acceptance criteria

- [ ] A student can run an owner-only day without reading JSON or a tool name.
- [ ] The owner always appears on the crew and cannot be hired, fired or promoted away.
- [ ] The 12-hour cap and fatigue are visible and enforced.
- [ ] Owner labour appears as unpaid in payroll and mints no wage expense.
- [ ] The certification exemption is explained and does not apply to hired workers.
- [ ] Span of control is visible and blocks further delegation when full, with a named next action.
- [ ] An injured worker's queued task can be reassigned.
- [ ] Every assignment and refusal appears in the journal.
- [ ] The owner's ring and payroll row show `unpaid`, never a missing wage read as zero cost of labour.
- [ ] The assignment preview shows hours before -> after and fatigue before -> after, labelled as an estimate until the day settles.
- [ ] `Delegate` and `Hire` are never disabled without a written reason and a next action.
- [ ] The owner panel and assignment dialog are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: the owner cannot be hired or fired, the span blocks the 11th report, and a refusal changes no hours.

## Core dependencies (out of scope)

- Wage bands, fatigue coefficients, span limits and the hour cap are engine rules (`labour.json:25`; `labor.ts:504-517`; `delegation.ts:35-39`).
- Qualification and certification logic is engine code; the UI shows the outcome (`scheduler/index.ts:289-316`).
- Worker injury and illness are seeded by the engine; the owner's own health is out of scope by design.
- Off-farm income and NAV treatment are engine scoring (`people-desk.tsx:797-895` reads only the published offers).
