# Parts-on-paper repair - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/43-parts-on-paper-repair-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Equipment desk still renders a machine list with a condition gauge, an aggregated repair quote, a read-only parts table and a "Repair & resume" block, and the machine-care wizard narrows a machine to an available operation. What is missing is the entire teaching loop: no parts-required-versus-on-hand gate, no disabled Complete with a shortfall reason, no parts-order wizard that names the waiting jobs, no full-condition anchor or book-value-after line on the quote, no deferred-upkeep haircut list, and no finding row for a paper repair or a NAV-compounding value change. Re-audit confirms every one of those concepts is engine-owned (or absent) and none has crossed into a player surface.

## What the prompt asks for

- Refuse repair completion until on-hand parts cover the job, with the shortfall named.
- Anchor the quote to full-condition value so a low book value cannot compound NAV.
- Post parts, labour and the condition change exactly once per job.
- Show the upkeep haircut while a job is deferred.
- Gate preventive work by its due window.
- Record each attempt as held or not-held; a paper repair or compounded NAV is a finding.
- Guided surfaces: Shop desk, repair job card, parts order, machine card, upkeep list, NAV breakdown.
- Parts order: part picker (name, unit, on-hand), whole-number quantity defaulted to the shortfall, bounded by job need and supplier limit, unit price × quantity = cost plus delivery day before submit.
- Machine picker names machines by condition band; job picker narrows to that machine's open jobs; mechanic picker groups available / busy / off-shift with a written reason per disabled option.
- Complete stays visible and disabled with the shortfall in the footer, never removed, and links to the parts order for exactly those parts.
- Machine card: condition band, hours, next service, "repair needed" chip. Job card: required vs on hand, labour hours, quote, disabled Complete.
- Quote breakdown: full-condition value, condition factor, parts, labour, total, book value after.
- Receipts: repair ends with parts consumed, labour hours, condition change and the single posting line; parts order ends with "ordered 2 bearings - arrives day 8 - 1 job waiting".
- Accessibility: condition as percent + band + bar; labour as "4 h"; parts as "2 on hand / 4 required"; keyboard row navigation; focusable disabled Complete; 360 px with 44 px steppers.

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machine card with condition band, hours, next service, repair chip | partial | partial | no | `MachineRow` renders name, id, condition gauge and a `Repair {n}d` chip (`src/_astro/src/components/game/equipment-desk.tsx:249-283`); condition/hours read in `machine-plan.ts:52-97`; the picker is raw id (`equipment-desk.tsx:256-258`) |
| Job card with parts required vs on hand, labour, quote, disabled Complete | no | no | no | Only a read-only "Repair & resume" block `src/_astro/src/components/game/equipment-desk.tsx:1749-1762`; no Complete control; engine gate is out of scope |
| Parts order with shortfall default, bounds, cost and delivery | no | partial | no | The shop dialog sells catalog products by name (`src/_astro/src/components/game/shop-dialog.tsx:65-88`); `orderParts` exists only in the engine; no parts-order wizard on any surface |
| Quote aggregated from parts, labour, total and days | partial | partial | no | `repairQuote` sums only parts/labour/total/downtime (`src/_astro/src/game/machine-dossier.ts:279-309`); rendered at `equipment-desk.tsx:1751-1762` |
| Quote anchored to full-condition value with a condition factor and book value after | no | no | no | No `fullConditionValueCents`, condition factor or book-value-after line appears in `machine-dossier.ts:279-309` or the desk |
| Upkeep haircut visible while deferred | partial | partial | no | Upkeep is one header metric `planValue(plan,'Upkeep')` (`equipment-desk.tsx:2199,2232`); there is no deferred list, haircut or due window |
| Preventive work gated by its due window | partial | partial | no | Maintenance/calibration rows and next-service facts appear (`machine-dossier.ts:52-71`; `equipment-desk.tsx`), but no due-window gate card |
| Post once per job | partial | partial | no | One ledger posting is engine-side; the action dialog's receipt stage is generic (`src/_astro/src/components/game/action-dialog.tsx:115,477-510`) |
| Paper repair / compounded NAV flagged as a finding | no | no | no | Integrity Findings card pins probe findings only (`integrity-desk.tsx:1153-1220`); no machinery finding is wired |
| Mechanic picker grouped by availability | no | partial | no | `machine-care-wizard.tsx:30-42` picks machine and operation only; operations are filtered to `entry.available` (`machine-care-wizard.tsx:35-37`), so an unavailable repair disappears |
| Empty state | partial | partial | no | "No repair quote reported for this machine." (`equipment-desk.tsx:1752-1754`); the prompt's open-jobs copy is absent |

## Gaps

- `repairQuote` (`machine-dossier.ts:279-309`) aggregates quote records linked to a machine and prints parts, labour, total and days. It never reads condition or a full-condition basis, so the prompt's central "anchored to full-condition value" line cannot be shown.
- The "Repair & resume" block (`equipment-desk.tsx:1749-1762`) has no parts gap, no condition-after, no book-value-after and no Complete control anywhere on the desk.
- The parts table lists linked parts with condition and value but not required-versus-on-hand and has no job linkage; there is no `Complete` button to keep visible and disable.
- `machine-care-wizard.tsx:35-37` filters operations to `entry.available`, so a repair the engine considers unavailable vanishes instead of staying visible with its reason — a direct violation of "don't hide a disabled option."
- `orderParts` is engine-only; the player-facing shop sells catalog products, so ordering a bearing part has no Guided path and no "jobs waiting" line.
- Upkeep is one number (`equipment-desk.tsx:2199,2232`). There is no deferred list, haircut, due window or NAV debt line.
- The machine picker uses raw ids and labels (`equipment-desk.tsx:256-258`); the condition band is a separate gauge, not part of the option name ("Tractor 150 - worn 62%").
- The mechanic is not a picker. The repair tool takes a worker argument in the engine schema, so availability grouping never appears and a busy mechanic is a silent delay.
- A repair that raises value above the condition-scaled basis would look like free NAV, and nothing flags it as a finding.
- Quote comparison ranks vendors by total but never by the condition the quote assumes, so a cheap quote for a low-condition machine can look better than it is.

## Proposed UX

- **Equipment desk:** keep the machine list first; selecting one opens three zones one at a time — Job card, Parts order, Upkeep. Reuse the existing office tab shell; do not add a desk.
- **Machine card:** `Tractor 150 - worn 62%`, hours, next service `day 280`, and a `repair needed` chip. Condition is percent + band word + bar, reusing `MetricGauge`.
- **Job card:** parts rows `bearings 2 on hand / 4 required`, labour `4 h`, quote `full-condition value $80,000 × 62% = $49,600 basis · parts $900 + labour $400 = $1,300 · condition 62% → 90% · book value after $72,000`, with the full-condition anchor named.
- **Complete:** visible, disabled, footer `needs 2 more bearings`, Enter opens the parts order prefilled with exactly those parts. Never removed, never a mystery.
- **Parts order:** part picker with name, unit and on-hand; quantity stepper defaulted to the shortfall (2), bounded by job need and supplier limit; footer `cost $160 · cash after $12,400 · arrives day 8` and `1 job waiting`; a delivery date the engine does not publish reads `Date unavailable`.
- **Mechanic picker:** grouped `Available`, `Busy - job #12`, `Off-shift - back day 8`; a disabled option keeps its reason in text.
- **Upkeep list:** each deferred item with due window (`opens day 260`) and haircut (`-$1,200 value`) plus a total, so deferring is visibly not free.
- **NAV line:** the machine's condition-scaled value and the upkeep debt line, read from scoring and never recomputed.
- **Receipts:** a completed repair shows parts consumed, labour hours, condition change, one posting line and `Machine card`; a parts order shows `ordered 2 bearings - arrives day 8 - 1 job waiting`. Both stay in the dialog, not a toast, reusing the action dialog's preview → receipt stage pattern (`action-dialog.tsx:115,477-510`).
- **Finding row:** a completion without parts, or a repair that raised value above the condition-scaled basis, is held with a text banner until acknowledged.
- **Empty state:** "No open repair jobs. Scheduled maintenance appears here when it is due."
- **Flow:** machine card → job card → parts order → wait → Complete → receipt → condition bar settles → upkeep.

## Data and server needs

- Add a `RepairJobView` with parts required/on-hand, labour hours, `quote {fullConditionValueCents, conditionFactor, partsCents, labourCents, totalCents, conditionBefore, conditionAfter, bookValueAfter, postingOnce}`; today `ForageLotView`-style projections exist but no repair-job row does (`protocol.ts:3642-3654` shows the pattern).
- Add a parts-order preview: unit price × quantity = cost, cash after, delivery day or `Date unavailable`, and waiting jobs.
- Add an `UpkeepView`: items with due window, haircut cents and total; project the engine's upkeep constants rather than a client rate.
- Group mechanic availability from the scheduler (available / busy / off-shift with reason) instead of a free worker id.
- Publish the machinery NAV basis and upkeep debt row for display; never adjust NAV in the client.
- Keep seed redaction; part counts, prices and condition are player-visible and are not RNG seeds.

## Accessibility

- Condition reads as percent + band word + bar; money carries currency; labour reads `4 h`; parts read `2 on hand / 4 required`.
- The parts table stacks at 360 px as `bearings - 2 on hand / 4 required`; the quote breakdown never scrolls sideways.
- Reduced motion: the condition bar jumps to its final value; no needle sweep or count-up.
- `Upkeep` is explained as "maintenance you owe the machine".
- Keyboard path: the job card's parts list is navigable row by row; the disabled Complete is focusable and reads its shortfall; Enter opens the parts order; Escape closes the dialog returning focus to the machine card.
- All stepper buttons are 44 px; the quantity field is a number input with a visible unit label.

## Player mental model and learnability

- **Prerequisites:** a machine wears, needs parts and loses value when neglected.
- **Likely misconception:** a repair is a journal entry, and a cheap machine repaired becomes expensive. The parts gate and the full-condition quote correct both.
- **First success:** ordering the missing parts and completing the job when they arrive, with the condition bar settling.
- **Teaching order:** wear → due window → parts → quote → completion → upkeep haircut.
- **Safe practice:** Practice mode; a repair can be previewed without posting and the parts order can be cancelled before delivery.

## Usability risks

- **The Complete button is assumed broken** - prevention: it is disabled with `2 of 4 parts on hand` and a link to order; recovery: the parts order opens prefilled.
- **The quote is mistaken for book value** - prevention: the breakdown labels the full-condition basis and condition factor; recovery: the NAV line explains the condition scaling.
- **Deferred upkeep looks free** - prevention: the haircut is shown on the machine card; recovery: the upkeep list totals it.
- **A repair compounds NAV** - prevention: value is condition-scaled after the job and the quote shows book value after; recovery: the row is flagged as a finding.
- **The dealer has no parts and Complete gives no path** - prevention: the footer names the shortfall and supplier availability (`2 backordered, restock day 12`); recovery: the parts order offers a substitute or a wait.
- **Trust risk - a missing delivery date reads as "today"** - prevention: the order shows `Date unavailable` in words; recovery: the job card flags `arrival unknown` while parts are in transit.
- **An unavailable repair disappears from the wizard** - prevention: keep every operation with an availability reason (`machine-care-wizard.tsx:35-37` currently filters them out); recovery: the disabled option links to the parts or mechanic that would clear it.

## Emotional experience and pacing

- **Before:** the satisfaction of a tidy job — parts, labour, done.
- **During:** the friction of waiting for parts, made legible rather than mysterious.
- **After:** relief when the machine is whole, and a report if value compounded.
- **Peak and ending:** the peak is the condition bar reaching its settled value after a real repair; the ending is a machine back on the job. Remove the feeling that maintenance is paperwork.

## Juice and feedback moments

- **Parts arrive** (level 2): the on-hand count updates and Complete enables; reduced motion: static count; sound: one soft clunk, opt-in.
- **Repair completes** (level 2): the condition bar settles and the paused work order resumes; reduced motion: final values; sound: one warm mechanical click, opt-in.
- **Paper repair or compounded NAV** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should parts delivery be same-day or multi-day, and does the wait teach anything beyond patience?
- How much of the shop should a student manage by hand before it becomes a second job?
- Is the upkeep haircut best shown as a percent or a dollar amount — and does the engine publish a stable basis for it?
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
- [ ] No raw machine/job id is a primary label; the machine is named with its condition band.
- [ ] The parts quantity is whole-number, defaulted to the shortfall, bounded and unit-labelled; a missing delivery date reads `Date unavailable`.
- [ ] The quote shows parts, labour, condition change and book value after, anchored to full-condition value, before commitment.
- [ ] Both dialogs end in an in-dialog receipt with the posting line and waiting jobs; they share one shell.
- [ ] A disabled option keeps its reason in text, Escape closes with focus return, and the mechanic picker groups availability.
- [ ] At 360 px the parts list and quote breakdown do not overflow horizontally, and an axe scan reports no serious/critical violations.
- [ ] A test names the behaviour: with 2 of 4 parts on hand, Complete is disabled, the footer names the shortfall, and it enables when the order arrives.

## Core dependencies (out of scope)

- Parts inventory and repair completion are engine authority; the UI shows counts and the refusal only.
- Quote maths and full-condition value are engine authority; the UI never recomputes them.
- Upkeep haircuts and due windows are engine rules; the UI displays them.
- NAV is scoring authority; the UI never adjusts it.
- If the engine does not publish a delivery date, the parts order shows `Date unavailable` rather than a guess.
