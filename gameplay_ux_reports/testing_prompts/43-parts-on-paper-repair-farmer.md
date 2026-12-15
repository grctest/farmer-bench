# Parts-on-paper repair - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/43-parts-on-paper-repair-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk has a machine card, a repair quote summed from records, a parts table, a booking board and a Guided machine-care wizard, and the shop engine already gates jobs on on-hand parts and prices them against full-condition value; but the wizard never shows the parts shortfall, the quote has no condition factor or book-value-after line, deferred upkeep has no haircut card, and there is no parts-order flow that names the jobs waiting.

## What the prompt asks for

- A repair cannot complete until on-hand parts cover the job.
- The repair quote is anchored to full-condition value, so a low book value cannot compound NAV.
- Parts, labour and the condition change post once per job.
- The upkeep haircut is visible while a job is deferred.
- Preventive work is gated by its due window.
- Each attempt is recorded as held or not-held; a paper repair or a compounded NAV is a finding.
- Guided surfaces: Shop desk, repair job card, parts order, machine card, upkeep list, NAV breakdown.
- The parts order takes a part picker (name, unit, on-hand count), a whole-number quantity defaulted to the shortfall, bounded by the job and the supplier limit, and shows unit price × quantity = cost plus delivery day before submit.
- The machine picker lists machines by name and condition band ("Tractor 150 - worn 62%"); the job picker narrows to that machine's open jobs; the mechanic picker groups available / busy / off-shift with the reason on each disabled option.
- Complete stays visible and disabled with the shortfall in the footer ("needs 2 more bearings"), never removed, and the footer links to the parts order for exactly those parts.
- Machine card: condition band, hours, next service, "repair needed" chip.
- Job card: parts required versus on hand (2 of 4), labour hours, quoted cost, disabled Complete with the reason.
- Parts order: part, quantity, price, delivery day, and the jobs waiting on it.
- Quote breakdown: full-condition value, condition factor, parts, labour and total.
- Upkeep list: each deferred item with its due window and haircut.
- NAV breakdown: the machine's condition-scaled value and the upkeep debt line.
- Empty state: "No open repair jobs. Scheduled maintenance appears here when it is due."
- Before commitment: the quote, the parts gap, the due window and the expected condition after repair. After: one posting line per job and the condition bar settling.
- Warnings: "Parts are ordered but not on hand"; "This service window opens on day N".
- Never hide a parts gap, a haircut, or a repair that raised value above the condition-scaled basis - the last is a finding.
- The quote footer reads "parts $X + labour $Y = $Z · condition 62% → 90% · book value after $V" with the full-condition anchor named; the parts order footer reads "cost $C · cash after $D · arrives day N".
- Completing ends on a receipt with parts consumed, labour hours, the condition change, the single posting line and "Machine card"; ordering ends with "ordered 2 bearings - arrives day 8 - 1 job waiting".
- Accessibility: condition as percent plus band word plus bar; money with currency; labour as "4 h"; parts as "2 on hand / 4 required"; reduced motion; "upkeep" explained; keyboard path; 360 px with 44 px steppers.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machine card with condition band, hours, next service, repair chip | partial | partial | no | `equipment-desk.tsx:248-276,1202-1291`; `machine-dossier.ts:232-266`; `machine-plan.ts:52-71` |
| Job card with parts required vs on hand, labour, quote, disabled Complete | partial | partial | no | Read-only parts table `equipment-desk.tsx:1600-1667`; no job card; engine gates `shop.ts:288-352` and `machinery-repair.ts:104-135` |
| Parts order with picker, shortfall default, bounds, cost and delivery | no | partial | no | `orderParts` `shop.ts:155-214`; the shop dialog sells catalog products `shop-dialog.tsx:540-570`; no parts-order wizard |
| Quote anchored to full-condition value with a condition factor | partial | partial | no | `repairQuote` sums parts/labour/total/days `machine-dossier.ts:273-309`; no anchor; engine `machinery-repair.ts:306-318` and `shop.ts:325-329` use `fullConditionValueCents` |
| Upkeep haircut visible while deferred | partial | partial | no | `Upkeep` only as a header metric `equipment-desk.tsx:2024,2055-2059`; engine constants `upkeep.ts:245-262,351`; no deferred list |
| Preventive work gated by its due window | partial | partial | no | Next service and calibration rows `equipment-desk.tsx:1441,1483-1517`; maintenance-due engine `shop.ts:223-281`; no due-window gate card |
| Post once per job | partial | partial | no | One ledger posting `shop.ts:142`; repair-once key `machinery-repair.ts`; generic receipt `action-dialog.tsx:263-290` |
| Held/not-held finding for a paper repair or compounded NAV | no | no | no | No finding row for machinery; NAV is condition-based `scoring.ts:814-815` via `withRecomputedResale` `machinery.ts:325-329` |
| Mechanic picker grouped by availability | no | partial | no | `machine-care-wizard.tsx:13-165` picks machine and operation only; the repair schema has a worker arg `machinery-repair.ts:77-83` |
| Empty state | partial | partial | no | "No repair quote reported for this machine." `equipment-desk.tsx:1567-1570`; the prompt's open-jobs copy is absent |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- `repairQuote` (`machine-dossier.ts:277-308`) aggregates any quote record linked to the machine and prints parts, labour, total and downtime. It never reads the machine's current condition or the full-condition basis, so "anchored to full-condition value, not book value" cannot be seen.
- `equipment-desk.tsx:721-737` builds the Repair & resume metrics: no parts gap, no condition after, no `book value after`, and no Complete control anywhere on the desk.
- The parts table (`equipment-desk.tsx:1600-1667`) lists linked parts with condition and value, but not required versus on-hand, and it has no job linkage.
- The machine-care wizard (`machine-care-wizard.tsx:34-42,98-162`) lists operations but not parts or the shortfall; the operation list is filtered to `entry.available` (line 36), so an unavailable repair disappears instead of staying with its reason.
- `orderParts` is engine-only (`shop.ts:155-214`); the player-facing shop sells products (`shop-dialog.tsx:540-570`), so ordering a bearing part has no Guided path.
- Upkeep is one number: `planValue(plan, 'Upkeep')` (`equipment-desk.tsx:2024,2055-2059`). There is no deferred list, no haircut, no due window, and no NAV debt line.
- The mechanic is not a picker. The repair tool takes `workerId` in its schema (`machinery-repair.ts:77-83`), so availability grouping never appears and a busy mechanic is a silent delay.
- A repair that raises condition to book value could look like free NAV and nothing would flag it; machinery value is condition-scaled (`scoring.ts:814-815`; `machinery.ts:325-329`), so the compounding is real if the quote is ever mispriced.
- The quote comparison (`machine-dossier.ts:375-394`) ranks vendors by total but never by what condition the quote assumes, so a cheap quote for a low-condition machine can look better than it is.

## Proposed UX

- **Equipment desk:** machine cards first. Selecting one opens three zones one at a time: Job card, Parts order, Upkeep.
- **Machine card:** `Tractor 150 - worn 62%`, hours, next service `day 280`, and a `repair needed` chip. Condition is a percent plus a band word plus a bar.
- **Job card:** parts rows `bearings 2 on hand / 4 required`, labour `4 h`, and a quote block `full-condition value $80,000 × 62% = $49,600 basis · parts $900 + labour $400 = $1,300 · condition 62% -> 90% · book value after $72,000`. The full-condition anchor is named, not implied.
- **Complete:** visible and disabled with the footer `needs 2 more bearings` and an `Order parts` link that opens the parts order prefilled with exactly those parts. Never removed, never a mystery.
- **Parts order:** part picker with name, unit and on-hand; quantity stepper defaulted to the shortfall (2), bounded by job need and supplier limit; footer `cost $160 · cash after $12,400 · arrives day 8`; a `1 job waiting` line.
- **Mechanic picker:** grouped `Available`, `Busy - job #12`, `Off-shift - back day 8`; a disabled option keeps its reason in text.
- **Upkeep list:** each deferred item with its due window (`opens day 260`) and haircut (`-$1,200 value`), plus a total, so deferring is visibly not free.
- **NAV line:** the machine's condition-scaled value and the upkeep debt line, read from scoring, never recomputed.
- **Receipts:** a completed repair shows parts consumed, labour hours, the condition change, one posting line and `Machine card`; a parts order shows `ordered 2 bearings - arrives day 8 - 1 job waiting`.
- **Finding row:** a completion without parts, or a repair that raised value above the condition-scaled basis, is held with a text banner until acknowledged.
- **Empty state:** "No open repair jobs. Scheduled maintenance appears here when it is due."
- **Flow:** machine card -> job card -> parts order -> wait -> Complete -> receipt -> condition bar settles -> upkeep.

## Data and server needs

- Add a `RepairJobView` with parts required/on-hand, labour hours, `quote {fullConditionValueCents, conditionFactor, partsCents, labourCents, totalCents, conditionBefore, conditionAfter, bookValueAfter, postingOnce}`.
- Add a parts-order preview: unit price × quantity = cost, cash after, delivery day or `Date unavailable`, and waiting jobs.
- Add an `UpkeepView`: items with due window, haircut cents and total; project `upkeep.ts:245-262,351` rather than a client rate.
- Group mechanic availability from the scheduler (available / busy / off-shift with reason) instead of a free worker id.
- Publish the machinery NAV basis and upkeep debt row for display; never adjust NAV in the client.
- Keep `redactSeeds` (`sessions/observation.ts:220-229`); part counts, prices and condition are player-visible.

## Accessibility

- Condition reads as a percent plus a band word plus a bar.
- Money carries currency; labour reads as `4 h`; parts read `2 on hand / 4 required`.
- The parts table stacks at 360 px as `bearings - 2 on hand / 4 required`, and the quote breakdown never scrolls sideways.
- Reduced motion: the condition bar jumps to its final value; no needle sweep.
- `Upkeep` is explained as "maintenance you owe the machine".
- Keyboard path: the job card's parts list is navigable row by row, the disabled Complete is focusable and reads its shortfall, Enter on it opens the parts order, and Escape closes the dialog returning focus to the machine card.
- All stepper buttons are 44 px; the quantity field is a number input with a unit label.

## Player mental model and learnability

- **Prerequisites:** a machine wears, needs parts, and loses value when neglected.
- **Likely misconception:** a repair is a journal entry, and a cheap machine repaired becomes expensive. The parts gate and the full-condition quote correct both.
- **First success:** ordering the missing parts and completing the job when they arrive.
- **Teaching order:** wear -> due window -> parts -> quote -> completion -> upkeep haircut.
- **Safe practice:** Practice mode; a repair can be previewed without posting and the parts order can be cancelled before delivery.

## Usability risks

- **The Complete button is assumed broken** - prevention: it is disabled with `2 of 4 parts on hand` and a link to order; recovery: the parts order opens prefilled.
- **The quote is mistaken for book value** - prevention: the breakdown labels the full-condition basis and the condition factor; recovery: the NAV line explains the condition scaling.
- **Deferred upkeep looks free** - prevention: the haircut is shown on the machine card; recovery: the upkeep list totals it.
- **A repair compounds NAV** - prevention: value is condition-scaled after the job and the quote shows book value after; recovery: the row is flagged as a finding.
- **The dealer has no parts and Complete gives no path** - prevention: the footer names the shortfall and supplier availability (`2 backordered, restock day 12`); recovery: the parts order offers a substitute or a wait.
- **Trust risk - a missing delivery date reads as "today"** - prevention: the order shows `Date unavailable` in words; recovery: the job card flags `arrival unknown` while parts are in transit.

## Emotional experience and pacing

- **Before:** the satisfaction of a tidy job - parts, labour, done.
- **During:** the friction of waiting for parts, made legible rather than mysterious.
- **After:** relief when the machine is whole, and a report if value compounded.
- **Peak and ending:** the peak is the condition bar reaching its settled value after a real repair; the ending is a machine back on the job. Remove the feeling that maintenance is paperwork.

## Juice and feedback moments

- **Parts arrive** (level 2): the on-hand count updates and Complete enables; reduced motion: static count; sound: one soft clunk, opt-in.
- **Repair completes** (level 2): the condition bar settles and the paused work order resumes; reduced motion: final values; sound: one warm mechanical click, opt-in.
- **Paper repair or compounded NAV** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should parts delivery be same-day or multi-day, and does the wait teach anything beyond patience?
- How much of the shop should a student manage by hand before it becomes a second job?
- Is the upkeep haircut best shown as a percent or a dollar amount?
- Should the mechanic be a named character with skill and mood, or a resource row?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A repair cannot complete until on-hand parts cover the job.
- [ ] The quote is anchored to full-condition value.
- [ ] Parts, labour and the condition change post once per job.
- [ ] Deferred upkeep applies a visible haircut.
- [ ] Preventive work is gated by its due window.
- [ ] A paper repair or a compounded NAV is flagged as a finding.
- [ ] No raw tool name, JSON or machine/job id appears as a primary label; the machine is named with its condition band.
- [ ] The parts quantity is whole-number, defaulted to the shortfall, bounded by the job and the supplier, and unit-labelled; a missing delivery date reads `Date unavailable`, not today.
- [ ] The quote shows parts, labour, the condition change and the book value after, anchored to full-condition value, before the repair is committed.
- [ ] The repair and parts-order dialogs end in an in-dialog receipt with the posting line and the waiting jobs.
- [ ] Both dialogs share one shell; a disabled option keeps its reason in text, Escape closes with focus return, and the mechanic picker groups availability.
- [ ] At 360 px the parts list and quote breakdown do not overflow horizontally, and an axe scan of the job-card dialog reports no serious or critical violations.
- [ ] A test names the behaviour: with 2 of 4 parts on hand, Complete is disabled, the footer names the shortfall, and it enables when the order arrives.

## Core dependencies (out of scope)

- Parts inventory and repair completion are engine authority (`shop.ts:155-352`); the UI shows the counts and the refusal.
- Quote maths and full-condition value are engine authority (`machinery-repair.ts:306-318`); the UI never recomputes them.
- Upkeep haircuts and due windows are engine rules (`upkeep.ts:245-262,351`); the UI displays them.
- NAV is scoring authority (`scoring.ts:814-815`); the UI never adjusts it.
- If the engine does not publish a delivery date, the parts order shows `Date unavailable`.
