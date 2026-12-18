# Ditch - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-01-ditch.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the best-covered drainage asset in this batch. The Water desk filters infrastructure assets by `ditch|culvert|drain|tile|outlet|entrance|lane` and renders each with a condition gauge, `failed` badge and due day (`src/_astro/src/components/game/water-desk.tsx:466-473`, `:1934-1975`); the engine's unified asset watch list is rendered as rows with condition, service state (`ok`/`degraded`/`blocked`), `affects`, paused work orders and an enabling action (`water-desk.tsx:2033-2120`, `src/_astro/src/game/water-plan.ts:1189-1265`). A blocked-field banner names the asset and offers `Repair <kind>` (`water-desk.tsx:1989-2032`), a `Protect assets from a flood` chore exists (`src/_astro/src/game/action-catalog.ts:1560-1566`), and the glossary explains a ditch's 90-day clock (`src/_astro/src/game/glossary.ts:497-501`). Missing are the inspect/repair work-order sheets with cost, crew, machine and condition-after previews, the 90-day countdown in words on the row, a condition sparkline, NAV/holdings effects, and an AI watchlist panel.

## What the prompt asks for

- Decaying asset visible: condition, inspection due day, overdue days and failed state in plain numbers.
- Teach the 90-day rhythm: inspect before due; overdue uninspected ditches fail at night.
- Connect condition to service: failing ditch lowers drainage and blocks field work; repair restores both.
- Repair is real work: a construct job with crew, machine, time and money.
- Storm/flood damage bounded and explained; NAV moves with condition.
- Guided Farm: `Buildings & works` card with a `Drainage` group, condition meter, `Inspect in N days`, pinned blocked banner, Inbox and Deadline-wall reminders.
- Manual: `More tools -> Infrastructure` with asset picker, `Inspect`/`Repair`/`Construct`, read-only service effects and work-order list.
- AI cockpit: `Infrastructure watchlist` with condition, due day, failed state, derate and model inspect/repair calls.
- Inspection sheet: cost, crew hours, risk band and a plain failure sentence; repair sheet: work order, machine/crew, days, condition after and `What this prevents`.
- Specific failure copy for overdue, failed field, insufficient cash, no machine, storm damage already applied, pledged asset.
- Accessibility: condition as number/word/shape, due day in words, keyboard path, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Condition, due day, failed state on a row | partial | partial | no | `water-desk.tsx:1934-1975`; asset watch `:2055-2081` |
| 90-day inspection rhythm taught | partial | partial | no | glossary only `glossary.ts:497-501`; no countdown on card |
| Service chips / affected fields | partial | partial | no | `affects` badges `water-desk.tsx:2083-2093` |
| Blocked-field banner with repair path | partial | partial | no | `water-desk.tsx:1989-2032` |
| Inspect sheet with cost/hours/risk | no | partial | no | enabling tool opens generic dialog `action-dialog.tsx:471-505`; no deal lines `action-summary.ts:466-483` |
| Repair as work order with crew/machine | no | partial | no | `Repair <kind>` button only `water-desk.tsx:2014-2022` |
| Construct / improve in bounded steps | no | partial | no | no dedicated form surfaced |
| Flood protection with price | partial | partial | no | `protect-flood-assets` `action-catalog.ts:1560-1566` |
| Night failure receipt naming field | partial | partial | no | code prefix `language.ts:1060-1062`, generic notice card |
| NAV / holdings write-down line | no | no | no | no ditch projection in NAV views |
| Records > Infrastructure | partial | partial | no | search list `water-desk.tsx:2125-2149` |
| AI infrastructure watchlist | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No inspect or repair sheet.** The asset rows are read-only; the only action is the engine-published `enablingTool` resolved to an available action (`water-desk.tsx:484-489`, `:2106-2116`). No cost, crew hours, risk band, machine, days or condition-after appears before commitment - `actionSummaryLines` has no infrastructure case (`action-summary.ts:466-483`).
- **The 90-day clock is glossary-only.** The row prints `due day N` and `in N days` (`water-desk.tsx:2074-2081`) but no inspection period, last-inspected or overdue-in-words sentence; the glossary is the only place the rhythm is taught (`glossary.ts:497-501`).
- **No season sparkline or condition word.** `MetricGauge` shows a number and tone (`water-desk.tsx:1960-1972`); there is no `healthy/due/overdue/failed` word or trend, so condition is number + colour, not number + word + shape.
- **Service is a raw token.** `affects` values are title-cased (`water-desk.tsx:2086-2090`), e.g. `field_access` -> `Field access`, without the `Why?` note or drainage percentage the prompt asks for.
- **Paused work orders are raw ids.** The row prints `holds <ids joined>` (`water-desk.tsx:2094-2098`) rather than named work orders with a why-paused reason.
- **Storm protection is a generic tool.** `protect-flood-assets` takes `assetId` and `payForSandbags` (`action-catalog.ts:1560-1566`) but the Water desk shows no exposed assets, price or damage cap before the event.
- **No NAV link.** The asset projection (`water-desk.tsx:466-483`) carries no value/lien line; a `Not published` NAV note is not present anywhere for ditches.
- **No AI watchlist.** The cockpit streams logs (`log-panel.tsx:111`, `:239`); `AIScreen.tsx:432` offers no infrastructure panel.

## Proposed UX

- **Drainage group on the Water desk** (reuse `WaterDesk`, `office-dialog.tsx:288`): rename the asset watch block to `Drainage and crossings`, group ditch rows first, and print `Ditch D-2 · condition 62% (fair) · inspect in 3 days · last inspected day 39 · serves Field 4 drainage, Field 4 access`.
- **Ditch card**: condition ring with number + word + shape, a small season sparkline, `Due day 42` and `Overdue by 3 days` in words, status chip, service chips with a `Why?` expander, and one `Inspect now` action.
- **Inspection sheet** reuses the action dialog Details -> Review -> Receipt (`action-dialog.tsx:471-505`): cost, crew hours, expected risk band, the plain sentence "A poor inspection can cost condition; an uninspected overdue ditch is more likely to fail at night", cash after and confirm.
- **Repair sheet**: work-order summary, machine and crew pickers (unavailable entries kept with `in use until day 12`), estimated days, condition after and `What this prevents` (field access, drainage loss, NAV write-down). Confirm restates `Repair ditch D-2`.
- **Blocked-field banner** keeps its role="alert" (`water-desk.tsx:1991`) and names the ditch and field; replace `Repair <kind>` with `Repair ditch D-2`, `Inspect` and `Choose another field`, and keep the paused work order as a named, why-paused row.
- **Storm card**: list exposed assets, protection price and damage cap before the event; reuse `protect-flood-assets` with a priced preview.
- **Receipts**: inspection result, night failure (condition before -> after, asset, field, repair tool), storm damage with cap, repair completion and NAV change, each staying on screen until dismissed.
- **Records > Infrastructure** and **Empty state** already exist (`water-desk.tsx:1911-1914`, `:2125-2149`); keep them. Manual exposes the same actions in `More tools -> Infrastructure`; the AI cockpit gets a level 0-1 `Infrastructure watchlist` row per asset.

## Data and server needs

- Publish per-asset `kind`, condition, status word, inspection due day, last-inspected day, overdue days and a short trend series; the watch row already has condition, service state and affects (`water-plan.ts:1189-1197`).
- Publish a typed inspection/repair quote with cost, hours, machine and crew requirements, condition after and risk band, so the dialog can show a real deal.
- Publish named paused work orders with a why-paused reason instead of ids (`water-desk.tsx:2094-2098`).
- Publish storm exposure, protection price and damage cap per asset; keep the engine as the single authority for NAV value.
- Publish night failure as a structured receipt (asset id, field, condition delta, enabling tool) so it can be explained, not just red.
- Redaction: asset and work-order ids belong in disclosures; visible copy uses the asset name/kind and field names.

## Accessibility

- Condition is number + word + shape: `MetricGauge` (`src/_astro/src/components/common/game-ui.tsx:138-202`) already mixes number and bar; add the text state to its accessible name.
- Due day is a day number plus `in N days` words (`water-desk.tsx:2074-2081`); add the absolute day and a "past due" word form.
- Service chips keep text and gain a list alternative with `Why?` as exposed text, not a hover title.
- Keyboard path card -> Inspect -> Review -> confirm; action dialog Escape keeps a discard guard (`action-dialog.tsx:446-463`) and focus returns to the card.
- Reduced motion removes the ring animation; `prefers-reduced-motion` seed at `global.css:216`; juice levels never exceed 3 (`juice.ts:11-16`).
- At 360 px the asset rows and service list stack (the current rows use `flex-wrap`, `water-desk.tsx:2053`); `Inspect`, `Repair` and snooze keep 44 px targets; axe clean with the repair sheet open.

## Player mental model and learnability

- **Prerequisites:** water must leave a field and machines need access.
- **Likely misconception:** a ditch is a static map decoration. It decays on a 90-day clock and can fail at night; the card must show condition, due day and service chips together.
- **First success:** inspect one ditch before its due day and see condition and next due day update.
- **Teaching order:** condition and due day, inspect, service effects, failure and blocked field, repair with a work order.
- **Safe practice:** a starter ditch far from harvest so the first overdue inspection is survivable; no drainage tutorial exists today, so this is a new teaching scenario.

## Usability risks

- **Letting inspection go overdue** - prevention: countdown, Inbox and Deadline wall; recovery: "Inspection overdue" explains higher failure risk and offers `Inspect now`.
- **Repairing without a machine or crew** - prevention: the repair sheet shows both before confirm; recovery: "No machine available" offers `Assign another machine` or `Queue the work order`.
- **Reading a field block as a crop problem** - prevention: the banner names ditch and field (`water-desk.tsx:2002-2006`); recovery: `Repair`, `Inspect`, `Choose another field`.
- **Trust risk - storm damage as random or a missing condition as zero** - prevention: receipt states condition lost, cap and NAV change; `Not published` already used for missing figures (`water-desk.tsx:2071-2072`); recovery: protection offered before the next storm.
- **Disabled `Repair` with no visible reason** - prevention: when no action is available the row says "Repair is not available in this phase" (`water-desk.tsx:2008-2011`); recovery: `Choose another field` is still offered.
- **Duplicate failure banners** - prevention: one banner per blocked field that replaces rather than appends; recovery: dismissing keeps the blocked chip.

## Emotional experience and pacing

- **Before:** stewardship and quiet awareness of drainage.
- **During:** a satisfying inspection rhythm with a little risk; decision surfaces stay at level 1 (`juice.ts:11-16`).
- **After:** relief when a field reopens; responsibility when a failure was avoidable.
- **Peak and ending:** the blocked banner clearing is the peak; the receipt with avoided loss is the ending. Remove the feeling of a hidden timer.

## Juice and feedback moments

- **Inspection receipt** (level 2): condition ring moves and new due day prints; reduced motion: instant ring; sound: none.
- **Failure at night** (level 2): card turns red and field banner appears; reduced motion: static banner; sound: none.
- **Repair complete** (level 3): ring refills and banner clears; reduced motion: final state; sound: gravel, opt-in.
- **Storm protection** (level 1): price and covered assets show before the event; reduced motion: same; sound: none.

## Open questions

- Is 90 days long enough that students forget, and is the reminder the only thing saving them?
- Does the current raw `Field access` chip read as a real service loss to a student?
- Should the service effect be a percentage or a plain "field blocked" state?

## Acceptance criteria

- [ ] A student can inspect and repair a ditch without reading a tool name, JSON or an asset id.
- [ ] Every expensive action has a preview and confirmation with cost, hours and condition after.
- [ ] Inspection, failure, storm and repair results appear in the journal/inbox and are inspectable.
- [ ] A student can explain the 90-day rhythm and why overdue is risky.
- [ ] Condition, due day and failed state are visible without opening a report.
- [ ] A failed ditch blocks the named field with a reason and a repair path.
- [ ] Repairing restores condition and visibly reopens the field.
- [ ] Storm damage is capped, explained and reflected once in NAV.
- [ ] A rejected action changes no condition, cash or access.
- [ ] Missing values read `Not published`, never zero; at 360 px rows do not overflow and axe is clean.
- [ ] A test would fail if an overdue ditch's failure receipt omitted the field name.

## Core dependencies (out of scope)

- The service effect from ditch condition to drainage and field access is engine-owned (`water-plan.ts:1258-1265` only reads the published state).
- Inspection risk, seeded night outcomes and the 90-day clock are engine rules.
- Storm/flood damage targeting infrastructure, damage caps and NAV pricing come from the engine; the UI reads the seam.
- A per-asset last-inspected/trend series must be published before the card can show it.
- Repair construct jobs and crew/machine binding are engine work orders; the UI can only stage and confirm them.
