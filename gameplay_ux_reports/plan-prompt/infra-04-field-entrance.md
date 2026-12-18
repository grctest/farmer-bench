# Field entrance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-04-field-entrance.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and structurally the same as the lane and culvert cases. The Water desk treats `entrance` as a drainage/access asset (`src/_astro/src/components/game/water-desk.tsx:466-473`, `:1934-1975`) and the engine watch list carries `serviceState`, `affects`, `pausedWorkOrderIds` and an enabling repair tool (`src/_astro/src/game/water-plan.ts:1189-1265`); the blocked banner names the failing asset and offers a repair (`water-desk.tsx:1989-2032`). The prompt's defining moment - a named paused work order that a repair visibly resumes - is not delivered: the row prints raw paused ids (`water-desk.tsx:2094-2098`), there is no `Why paused` text, no service map with entrance+lane badges, no repair preview naming which orders will resume, and no 180-day clock in words. The AI cockpit has no `Access watchlist`.

## What the prompt asks for

- Entrance as the visible "last mile" of access: small asset, big consequence.
- Condition, 180-day inspection clock, fields and work orders it gates.
- Repair through a real construct job; blocked work becomes executable.
- Teach maintenance is cheaper than a missed planting/harvest window.
- NAV and storm damage honest.
- Guided Farm: `Roads and access` group with one row per entrance; blocked-work banner; plan queue marks paused entries.
- Manual: `More tools -> Infrastructure` with picker, inspect/repair/construct and service panel.
- AI cockpit: `Access watchlist` with condition, due day, blocked work and model calls.
- Repair sheet: cost, days, condition after, and the exact work orders that will resume.
- Failure copy: entrance failed/work paused, insufficient cash, no machine, overdue, pledged, already completed.
- Accessibility: status in text/icon, paused orders announced, service map list alternative, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Entrance row with condition/due/failed | partial | partial | no | `water-desk.tsx:1934-1975`, `:2074-2081` |
| 180-day clock in words | no | no | no | no entrance-specific copy on the desk |
| Named paused work orders + `Why paused` | no | no | no | raw ids `water-desk.tsx:2094-2098`; `water-plan.ts:1196` |
| Blocked-work banner with repair path | partial | partial | no | `water-desk.tsx:1989-2032` |
| Resume work action | no | no | no | no resume control on banner |
| Service map (entrance + lane badges) | no | no | no | only `affects` chips `water-desk.tsx:2083-2093` |
| Repair preview naming resumed orders | no | partial | no | no deal lines `action-summary.ts:466-483` |
| NAV single-posted line | no | no | no | no entrance value projection |
| Plan queue marks paused | partial | partial | no | `PlanTray` exists `GameScreen.tsx:1132`; no entrance link |
| Records > Infrastructure | partial | partial | no | search list `water-desk.tsx:2125-2149` |
| AI access watchlist | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No entrance-specific card.** Asset rows are generic kind/id/condition (`water-desk.tsx:1934-1975`); there is no `Serves: Field 7`, last inspected or condition word, and no `in N days` tied to a 180-day period.
- **Paused orders are unreadable.** `holds <ids>` (`water-desk.tsx:2094-2098`) does not name the order, its crop, planned day or why it is paused - the prompt's first success is impossible.
- **No resume action.** The banner offers `Repair <kind>` and "choose another field" (`water-desk.tsx:2014-2025`), not `Resume work`.
- **No service map.** `affects` tokens are title-cased (`water-desk.tsx:2086-2090`); there is no combined entrance+lane badge row for a field.
- **No repair preview.** The enabling action (`water-desk.tsx:2106-2116`) opens the generic form, and `actionSummaryLines` has no infrastructure case (`action-summary.ts:466-483`), so the exact orders that will resume are not shown before commitment.
- **Days-saved estimate is absent.** Nothing labels a days-saved figure as an estimate, and the journal has no actual paused-days line for this feature.
- **No NAV line or AI panel.** No entrance value projection; the cockpit is logs (`log-panel.tsx:239`, `AIScreen.tsx:432`).

## Proposed UX

- **Roads and access group** on the Water desk (`office-dialog.tsx:288`): `Field 7 entrance · condition 71% (fair) · inspect in 12 days · serves Field 7`, with a status word and last-inspected line.
- **Blocked-work panel** built from `pausedWorkOrderIds` (`water-plan.ts:1196`): each named work order with type, crop, planned day and `Why paused: entrance F-7 has failed`, announced politely and keyboard reachable.
- **Repair sheet** reuses the action dialog (`action-dialog.tsx:471-505`): cost, crew, machine, days, condition after and `Will resume: Plant corn on Field 7` listed from the published paused orders; confirm restates `Repair entrance F-7`.
- **Service map**: a field row with an entrance badge and a lane badge together, with a text list alternative at 360 px.
- **Resume action** on the banner says `Entrance still failed - repair first` when disabled and links straight to the repair sheet; after a repair the plan entry turns green and starts.
- **Receipts**: inspection, failure, storm damage, repair and resumed work; the paused and resumed transitions each get one line and the days-saved figure is labelled `estimate` with the actual paused days in the journal.
- **Guided / Manual / AI**: Manual exposes the same actions in `More tools -> Infrastructure`; AI gets a level 0-1 `Access watchlist` row per entrance.

## Data and server needs

- Publish entrance inspection period, last inspected and status word; publish named paused work orders (type, crop, planned day, why-paused) instead of ids (`water-desk.tsx:2094-2098`).
- Publish a repair quote with cost, crew, machine, days, condition after and the list of orders that will resume.
- Publish resume-on-repair as engine state so the UI does not assume it in the browser.
- Publish the NAV delta once per failure/repair and a capped storm damage receipt.
- Publish a days-saved estimate with its assumption, plus the actual paused days for the journal.
- Redaction: asset and work-order ids in disclosures; visible copy uses field name, crop and days.

## Accessibility

- Status uses text + icon, not colour alone; `MetricGauge` (`game-ui.tsx:138-202`) supplies number/bar, add the word.
- Paused work orders are announced (`role="status"`/`aria-live="polite"`) and keyboard reachable; `Why paused` is exposed text, not a hover title.
- Service map has a text list alternative; amounts and days carry tabular figures and units.
- Keyboard path card -> blocked panel -> repair -> confirm; Escape with discard guard (`action-dialog.tsx:446-463`), focus returns to the card.
- Reduced motion removes the resume animation but not the state (`global.css:216`).
- At 360 px the blocked panel and service list stack; `Repair`, `Resume work`, `Choose another field` keep 44 px targets; axe clean with the panel open.

## Player mental model and learnability

- **Prerequisites:** a field needs a way in for machines and a work order needs a field.
- **Likely misconception:** the entrance is cosmetic once the lane reaches the field. The entrance itself gates the work order; the paused entry and banner must name it.
- **First success:** inspect an entrance before its 180-day due day and repair it to resume a paused planting order.
- **Teaching order:** what an entrance is, condition and due day, blocked work orders, repair and resume, maintenance versus a missed window.
- **Safe practice:** one entrance serving one small field so the first failure pauses a low-stakes order; no tutorial exists today.

## Usability risks

- **Not realizing which asset paused the order** - prevention: `Why paused` names the entrance; recovery: banner offers `Repair entrance` and `Resume work`.
- **Repairing without seeing what resumes** - prevention: repair sheet lists exact orders; recovery: the plan entry turns green and starts.
- **Waiting for the inspection to be due** - prevention: due-day chip and low-condition warning early; recovery: `Overdue inspection` explains risk.
- **Trust risk - days-saved read as settled** - prevention: label it `estimate` with its assumption; recovery: journal records actual paused days.
- **Disabled `Resume work` with no visible reason** - prevention: `Entrance still failed - repair first` on the button face; recovery: it links to the repair sheet.

## Emotional experience and pacing

- **Before:** momentum toward planting or harvest.
- **During:** the small frustration of a bottleneck, then a focused fix; decisions stay at level 1 (`juice.ts:11-16`).
- **After:** satisfaction as the job starts.
- **Peak and ending:** the paused order turning executable is the peak; the receipt with days saved is the ending. Remove the feeling of a silent queue loss.

## Juice and feedback moments

- **Work order pauses** (level 2): plan entry turns amber with the reason; reduced motion: static; sound: none.
- **Inspection** (level 2): condition and due day update on the card; reduced motion: instant; sound: none.
- **Repair resumes work** (level 3): entry turns green and begins; reduced motion: instant; sound: engine start, opt-in.
- **Storm damage** (level 2): cap and NAV line land in one receipt; reduced motion: static; sound: none.

## Open questions

- Does a paused work order teach faster than a failed one?
- Is 180 days so long that students only meet the entrance when it breaks?
- Should the entrance be visible on the field row before it blocks anything?

## Acceptance criteria

- [ ] A student can inspect and repair an entrance without reading a tool name, JSON or an id.
- [ ] Every expensive action has a preview and confirmation.
- [ ] Inspection, failure, storm, repair and resume results appear in the journal/inbox and are inspectable.
- [ ] A student can explain what an entrance is and why it blocks work orders.
- [ ] The repair preview names the exact work orders that will resume.
- [ ] A paused work order never disappears or silently fails.
- [ ] The entrance is inspectable on its 180-day clock with condition and due day.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing; missing values read `Not published`.
- [ ] At 360 px the panel and service list stack and axe is clean.
- [ ] A test would fail if a repair resumed an order not listed in the preview.

## Core dependencies (out of scope)

- Per-field work-order gating from entrance condition is engine-owned (`water-plan.ts:1258-1265`).
- Named paused work orders must be published in the observation/session view.
- Resume-on-repair, storm damage and NAV pricing come from the engine.
- The 180-day clock and seeded inspection risk are engine rules.
- Construct jobs and crew/machine binding are engine work orders; the UI only stages them.
