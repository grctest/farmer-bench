# Controlled drainage outlet - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-12-controlled-drainage-outlet.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already models a controlled outlet (retention curve, effective-drainage derate, blowout pressure) and `manage_water_ops` can set, block and unblock it, but the dashboard exposes only a read-only `outlet blocked` badge: there is no outlet card, retention gauge, work-window ribbon, release reminder, preview or receipt.

## What the prompt asks for

- One physical outlet per tile-drained field with two understandable states, free-flowing or controlled/blocked, shown as a gate diagram.
- Make the trade-off legible: held water means less runoff and a fuller soil profile, but wetter ground, worse trafficability and tighter work windows.
- Show retention in percent and millimetres and effective drainage in mm/day, tied to the next field operation - never as a bare status flag.
- Teach the seasonal rhythm: hold after harvest in wet weather, release before planting and heavy field work.
- Keep it reversible and fair: every change previews its effect, can be undone, and a mistake never silently costs a season.
- Guided Farm: an outlet card in the field drawer, an outlet badge on the field card (`Blocked 14 days`), a `Release before planting` suggestion and an Inbox reminder on the planned release date.
- Manual: More tools -> Water -> `Set drainage outlet` / `Block drainage outlet`, plus a field status panel with mode, blocked days, retention and effective drainage.
- AI cockpit: a Drainage timeline showing each mode change the model made, the retention it saw and the work-window consequence.
- Core loop: notice a wet field -> choose controlled or free -> confirm -> watch the badge, gauge and ribbon -> release by the planting date.
- Actions: inspect outlet, hold water, release outlet, what-if season preview, set release reminder, view history.
- Screens: outlet card, retention gauge, work-window ribbon, blocked banner, tile-drainage empty state, Records > Water history.
- Feedback: before blocking, the expected retention, soil-water rise, days to untrafficable and next window loss; one journal line on block; nightly updates and a trafficability warning; a release receipt with avoided water and nutrient loss.
- Progression: unlock with the first drained field, two tutorials, then a multi-field dashboard, a seasonal plan and an automation rule.
- Failure: specific refusals for no tile system, already blocked, flood warning and too-wet-even-open; a rejected action changes no mode, water or cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Outlet mode and blocked state visible per field | partial | partial | no | `drainage.outletControl/outletBlocked/outletSetDay` ride the field observation (`observe-views.ts:3023-3029`); the Water desk renders only an `outlet blocked` badge (`water-desk.tsx:1160-1164`) |
| Hold / release / block controls | no | partial | no | `manage_water_ops action:outlet` (`registry/water-operations.ts:281-300`) and `block/unblock` (`:330-370`); no action-catalog entry, only the generic specialist form (`action-catalog.ts:1249-1265`) |
| Retention shown as a number | no | partial | no | `controlledDrainageRetention` gives 35-60% (`water-operations.ts:764-777`), projected as `drainageRetention` with basis (`observe-views.ts:637-652`, `:804-825`); no component reads it |
| Effective drainage in mm/day | no | partial | no | `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185-203`), projected (`observe-views.ts:3014-3022`) and returned by `get_drainage_risk` (`observability.ts:2490-2510`); not rendered |
| Trafficability / work-window consequence | partial | partial | no | current-day `Field access` chip only when already blocked (`crop-plan.ts:99-109`); `frozen`/`saturated`/`trafficable` reason (`soil.ts:464-474`); no multi-day ribbon and the forecast caps at 7 days (`weather.ts:559-580`) |
| Preview before blocking | no | no | no | `water` is outside `DRY_RUN_DOMAINS` (`input-schema-fallbacks.ts:333-345`), so no outlet preview exists |
| Release suggestion or reminder | no | no | no | `suggestions.ts` has no drainage rule; memory commitments can hold a due day (`memory.ts:805-850`) but no game UI exposes them |
| Blocked banner with `Release` primary | no | no | no | no surface exists; the badge is passive (`water-desk.tsx:1160-1164`) |
| History and receipt | partial | partial | no | the generic turn receipt shows tool, code, message and details (`journal-panel.tsx:158-216`); no outlet history by field or season |
| Empty state teaches tile drainage | no | no | no | `No drainage records reported.` (`water-desk.tsx:1146-1149`) |
| AI drainage timeline | no | no | no | the AI cockpit is a log stream (`AIScreen.tsx:160-213`); grouped traces live only on RunDetail (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- No outlet control in the game UI: `manage_water_ops` has no catalog action, so the only path is the specialist tool list with a two-dozen-field form, and no hint explains `action` or `mode` (`action-catalog.ts:1249-1265`, `hints.ts:3-32`).
- The engine already publishes the retention story: `drainageRetention` with its basis and enabling tool sits in `infrastructure.derived` (`observe-views.ts:637-652`, `:804-825`), but `water-desk.tsx` reads only `assets` and `winterisation` from the infrastructure desk (`water-desk.tsx:350-376`).
- The blocked state is a badge without age, mode or consequence: `outletSetDay` is projected (`observe-views.ts:3027-3029`) but never shown, so `Blocked 14 days` cannot be rendered even though the data exists.
- Nothing pairs retention with trafficability: the `Field access` chip appears only after the field is already blocked (`crop-plan.ts:99-109`), and the field card's stress chips never show nutrients or drainage.
- No preview or undo: outlet changes are free and reversible in the engine (`water-operations.ts:698-760`) but the form gives no before/after, and the water domain has no dry run (`input-schema-fallbacks.ts:333-345`).
- No release reminder or suggestion: the seasonal rhythm has no surface, and the tutorial has only plant/tend/harvest/sell/day-7 objectives (`suggestions.ts`, `tutorial.ts:75-106`).
- The empty state neither teaches what a drained field does nor links to `install_tile` (`water-desk.tsx:1146-1149` vs `field-work.ts:1386-1490`).
- No glossary entry for `controlled drainage`, `retention` or `outlet` (`glossary.ts` term list), and no plain copy for drainage refusal codes in `language.ts:3-30`.
- The work-window ribbon cannot be built from today's data: the forecast horizon is capped at 7 days with a rising error scale (`weather.ts:559-580`, `:1719`), and only current-day trafficability is projected.

## Proposed UX

- **Water & Energy desk > Drainage group:** each tile-drained field becomes one row - field id, gate icon (open/closed), mode word (`Free` or `Controlled`), `Blocked 14 days`, retention `62%`, effective drainage `4.5 mm/day` and a trafficability chip. Ditch/culvert asset condition rows stay below in a collapsed `Assets` subsection.
- **Outlet card (one layer down):** a small gate diagram, two large segmented options `Open gate` / `Hold water` (not a checkbox), `Retention 0% -> 62%`, `Effective drainage 12 -> 4.5 mm/day` with units, `Blocked since Day 12`, and one consequence sentence: `Field work needs the gate open for 3 dry days.`
- **Retention gauge:** a labelled bar in percent with millimetres of retained water underneath, captioned `Protects: runoff and nutrient loss` and `Costs: trafficability and work windows`. Two captions, never colour alone.
- **Work-window strip:** seven honest day chips (`Plantable`, `Too wet`, `Frozen`) with a `Forecast` label and confidence note, plus `7 days shown - forecast limit` when the plan wants 14. While blocked, chips recompute from projected soil water and the field's own `saturated` reason.
- **Blocked banner on the field card:** `River Bottom 80 - outlet blocked 14 days` with `Release` as the primary button and `What it is holding` linking to the gauge.
- **What-if sheet:** block-day and release-day steppers, then `Retention +X%`, `Work days lost: N`, `Yield risk: low/medium/high` and the blowout warning - all labelled estimates with the basis line.
- **Release receipt:** `Held 62% for 21 days - avoided ~34 mm runoff and ~X kg N`, with the gauge dropping and the ribbon reopening; settled engine values only, with `Skip` to show the final numbers.
- **Release reminder:** a chip on the outlet card (`Release by Day 108 to plant corn`) that writes an Inbox commitment with `Release now`, `Snooze 3 days` and `Why this date?`.
- **Empty state:** `No tile-drained fields yet. Tile drainage moves excess water off a field. Install tile drainage` with an action link, not a dead sentence.
- **Manual:** keep the full `manage_water_ops` form, and add a read-only `Outlet status` panel above it that mirrors the card so each JSON field has meaning.
- **AI cockpit:** a `Drainage` row in the run summary listing each outlet change (`Day 112 - blocked`, `Day 108 - released`), the retention the model saw and the work window it traded against, sourced from transcript tool entries.

## Data and server needs

- Type and surface `infrastructure.derived.drainageRetention` (fraction, basis, enabling tool) in the Water desk view; it is already in the observation (`observe-views.ts:637-652`, `:804-825`).
- Add `outletControl`, `outletBlocked`, `outletSetDay`, `blockedDays`, `effectiveDrainageMmPerDay` and `retentionPct` to a typed field-drainage view; most already ride `fields` (`observe-views.ts:3014-3029`).
- Project a short work-window series per field (day, status `plantable|too wet|frozen`) or state explicitly that only a 7-day forecast exists; the engine assesses one day at a time (`work-windows.ts:189-230`).
- Include `dry_run` for the water domain, or a dedicated outlet preview, so `What if?` is honest (`input-schema-fallbacks.ts:333-345`).
- Add outlet mode changes to the named deadline/reminder list with a `releaseByDay` so the Inbox can act (`observe-alerts.ts:503-1030`).
- Add catalog actions `drainage-outlet-set` and `drainage-outlet-block` with `field_id`, `mode` and `action` prefilled so the ActionDialog renders a real form (`water-operations.ts:34-54`).

## Accessibility

- Gate state is text plus icon (`Open`, `Blocked`), never colour alone; the blocked badge always carries the day count.
- Retention appears as percent and millimetres, drainage as mm/day; both follow the player's unit setting.
- The two-state control is a real radio group or segmented control with arrow-key movement and a visible focus ring; the confirm sheet traps focus and returns it to the outlet card.
- The work-window chips are a labelled list (`aria-label="Work window for River Bottom 80"`) with status words, not just tint.
- Reduced motion: the gauge jumps to the new value with a one-frame highlight; no water-level animation is required for meaning.
- The blocked banner is announced politely once (`aria-live="polite"`), never assertively on every turn.

## Player mental model and learnability

- **Prerequisites:** the student knows a drained field sheds water and that machines need trafficable ground.
- **Likely misconception:** `blocked` means `protected`. The card must put retention and trafficability side by side and say the field is wetter, not safer.
- **First success:** block the outlet after harvest, advance a phase, and watch retention rise while the work-window chips tighten.
- **Teaching order:** read the outlet badge -> hold water -> watch the gauge and the trafficability warning -> release before planting -> read the release receipt.
- **Safe practice:** the `What if?` sheet lets a block/release pair be previewed before the first real change, and outlet changes are free and reversible.

## Usability risks

- **Leaving the outlet blocked into the planting window** - prevention: the reminder chip and Inbox commitment with a date; recovery: the blocked banner keeps `Release` primary and shows the days left.
- **Reading `Blocked` as `Protected`** - prevention: paired retention/trafficability captions and a warning when the field crosses the trafficability limit; recovery: the warning names the limit and the next dry window.
- **Trust risk: treating the retention number as exact** - prevention: label it an engine estimate with its basis string; recovery: the release receipt shows the settled avoided loss beside the estimate.

## Emotional experience and pacing

- **Before:** curiosity after harvest - the field is wet, the season is done, and the gate is a small piece of control.
- **During:** quiet stewardship; a nightly step on the gauge and a ribbon that narrows is enough tension.
- **After:** a small earned decision when the gate opens in time and the field stays workable.
- **Peak and ending:** the release receipt with avoided runoff and nutrient loss is the peak; the reopened ribbon is the ending. Remove the feeling that the outlet is an unexplained switch.

## Juice and feedback moments

- **Outlet blocked** (level 1): the badge flips to `Blocked 1 day` and the gate diagram swings closed; reduced motion: instant diagram; sound: none.
- **Retention climbs** (level 2): the bar steps up in percent and millimetres each night, with the retained-mm caption; reduced motion: value updates without the fill; sound: none.
- **Trafficability warning** (level 1, decision surface): the chip becomes a worded warning beside the ribbon; reduced motion: same; sound: none.
- **Release receipt** (level 3, milestone): the gauge drops, the ribbon reopens and the avoided-loss line settles; reduced motion: final values with a highlight; sound: none.

## Open questions

- Should percent or millimetres be the gauge headline, or should the card lead with the consequence and keep both as detail?
- How many dry days must a student see before `there is time to plant` feels believable?
- Is one outlet per field the right model, or should a whole drainage system share one gate - and does that change what the badge means?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can block and release an outlet and explain what each state does to water, trafficability and work windows.
- [ ] The outlet card shows retention, effective drainage and the next field-operation consequence before the player commits.
- [ ] A blocked outlet produces a visible warning when the field becomes too wet to work.
- [ ] The player can set a release reminder and act on it from the Inbox.
- [ ] Rejections are specific and non-destructive; nothing changes on a failed action.
- [ ] Every change appears in the journal and can be inspected later.

## Core dependencies (out of scope)

- The retention curve, drainage coefficient and blowout probability are engine-owned (`water-operations.ts:764-777`, `tile-drainage.ts:185-203`, `:469-500`); the UI shows their outcomes.
- Multi-day work-window projection is engine work; the UI cannot promise 14 days from a 7-day forecast (`weather.ts:559-580`).
- Whether an outlet is per field or per drainage system is an engine data-model decision.
- Tile installation design (spacing, depth, cost per acre) belongs to the tile-drainage feature (`field-work.ts:1386-1490`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.
- **Still open** (this report's own Gaps):
  - No outlet control in the game UI: `manage_water_ops` has no catalog action, so the only path is the specialist tool list with a two-dozen-field form, and no hint explains `action` or `mode` (`action-catalog.ts:1249-1265`, `hints.ts:3-32`). - still open
  - The engine already publishes the retention story: `drainageRetention` with its basis and enabling tool sits in `infrastructure.derived` (`observe-views.ts:637-652`, `:804-825`), but `water-desk.tsx` reads only `assets` and `winterisation` from the infrastructure desk (`water-desk.tsx:350-376`). - still open
  - The blocked state is a badge without age, mode or consequence: `outletSetDay` is projected (`observe-views.ts:3027-3029`) but never shown, so `Blocked 14 days` cannot be rendered even though the data exists. - still open
  - Nothing pairs retention with trafficability: the `Field access` chip appears only after the field is already blocked (`crop-plan.ts:99-109`), and the field card's stress chips never show nutrients or drainage. - still open
  - No preview or undo: outlet changes are free and reversible in the engine (`water-operations.ts:698-760`) but the form gives no before/after, and the water domain has no dry run (`input-schema-fallbacks.ts:333-345`). - still open
  - No release reminder or suggestion: the seasonal rhythm has no surface, and the tutorial has only plant/tend/harvest/sell/day-7 objectives (`suggestions.ts`, `tutorial.ts:75-106`). - still open
  - The empty state neither teaches what a drained field does nor links to `install_tile` (`water-desk.tsx:1146-1149` vs `field-work.ts:1386-1490`). - still open
  - No glossary entry for `controlled drainage`, `retention` or `outlet` (`glossary.ts` term list), and no plain copy for drainage refusal codes in `language.ts:3-30`. - still open
  - The work-window ribbon cannot be built from today's data: the forecast horizon is capped at 7 days with a rising error scale (`weather.ts:559-580`, `:1719`), and only current-day trafficability is projected. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
