# Pump - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-07-pump.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine really gates irrigation orders and stock water on a failed pump and emits named notices, but the dashboard has no pump card, pressure state, service list or blocked-order banner, and pump assets never appear in the Water desk.

## What the prompt asks for

- Show pump condition, the 110-day inspection clock and the water services it provides.
- Connect the pump to irrigation feasibility and stock water so the consequence is physical.
- Warn early when a pump-dependent order cannot deliver, including after dispatch.
- Make repair a real work order and make the water come back visibly.
- Keep power interaction understandable: a pump with no power does nothing.
- Guided Farm: a `Water` group with condition, due day and `Irrigation` / `Stock water` chips, a blocked-order banner naming the pump, and water status on the field and herd cards.
- Manual: `More tools` > `Infrastructure` / `Water` with inspect, repair, construct and a water service panel.
- AI cockpit: a `Water systems` panel with condition, due day, service headroom, blocked orders and the model's calls.
- Screens: pump card, pressure gauge, blocked-order banner, water service panel, stock-water card, repair sheet, receipts and an empty state.
- Feedback: a post-dispatch blocked notice emitted once; `No power - pump idle` with a link to generator or grid status; no silent no-water day.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pump condition, failed state and due day visible | no | partial | no | the pump asset is projected as `{id, kind, conditionPct, dueDay, failed}` (`observe-views.ts:2288-2296`) but the Drainage filter excludes it (`water-desk.tsx:369-373`); it appears only as a generic record (`records-dialog.tsx:79-108`) |
| 110-day inspection clock | no | no | no | `infrastructureDueDay('pump')` is engine-only (`infrastructure-service.ts:69-70`); no countdown or deadline reaches the UI |
| Irrigation order gated by a failed pump | partial | partial | no | order-time `IRRIGATION_ASSET_FAILED` with failed ids and `repair_infrastructure_asset` (`field-work-irrigation-gates.ts:46-66`); the paired gate is `pumpDependentOrdersGate` (`infrastructure-assets.ts:2711-2744`) |
| Post-dispatch failure reported, not silent | partial | partial | no | the Night notice `PUMP_DEPENDENT_ORDER_BLOCKED` names failed pump/well counts (`infrastructure-assets.ts:2844-2882`), surfaced as a generic inbox/alert line (`journal-panel.tsx:346-362`) |
| Stock water reflects a failed pump | partial | partial | no | `waterSystemStatus` returns `pumpServiceFactor`, `failedPumpAssetIds` and `failed` (`water-operations.ts:272-330`); the herd card shows only a raw reserve number (`animals-desk.tsx:798`, `herd-plan.ts:172`) |
| Blocked-order banner with repair/cancel/queue | no | no | no | no pump-specific banner component exists; the order error text is the only signal |
| Water service panel (fields, herds, orders) | no | no | no | `get_infrastructure_status` reports water service availability per pump/well (`registry/infrastructure.ts:419-425`) but no desk renders it |
| Pressure gauge (`normal` / `low` / `off`) | no | no | no | no pressure state is modelled or projected anywhere in `src/_astro` or the observation view |
| `Inspect` / `Repair` / `Construct` actions | no | no | no | the tools exist (`registry/infrastructure.ts:234-390`) but have no catalog entries (`action-catalog.ts`) |
| Power dependency (`No power - pump idle`) | no | no | no | no pump code path reads `powerAvailable` (`water-operations.ts`, `water-rights.ts`, `infrastructure-assets.ts` have no match) |
| Repair preview and recovered-service receipt | no | no | no | no pump preview or receipt exists; the NAV line is silent (`scoring-nav-helpers.ts:35-48`) |
| Empty state teaching what a pump does | no | no | no | no pump section or empty state exists in the dashboard |
| Water systems watchlist and model calls | no | no | partial | the AI cockpit is a job log/timeline (`AIScreen.tsx:167-213`); no water-systems panel exists |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- Pump assets are invisible in the Water desk: the Drainage card's filter excludes `pump` (`water-desk.tsx:369-373`) and the record list keys on record kind, while infrastructure assets project as kind `asset` (`records.ts:78-83`).
- The blocked irrigation order has no dedicated surface: the tool returns `IRRIGATION_ASSET_FAILED` (`field-work-irrigation-gates.ts:56-66`), but no banner names the pump, lists the field, or offers `Repair pump` / `Cancel order` / `Queue`.
- A post-dispatch failure is one notice line (`infrastructure-assets.ts:2861-2878`) buried in the generic Inbox; the order is not visibly paused with a next action in the plan.
- Stock water on the herd card is a bare `waterReserveL` read (`animals-desk.tsx:798`), not the engine's `waterSystemStatus` (`water-operations.ts:272-330`); a failed pump shows as zero reserve with no cause.
- No pressure state exists: there is nothing between the pump asset's condition and the irrigation order, so `normal` / `low` / `off` cannot be shown honestly without new derived state.
- Power and pump are not connected: the prompt's `No power - pump idle` has no engine backing, because no pump path reads the power seam.
- `desks.infrastructure.assetWatch` pairs well and pump rows (`observe-views.ts:1959-1960`, `observe-views.ts:1980`) and is projected every turn (`observe-views.ts:2253`), but nothing renders it.
- No pump deadline, low-condition warning, drought-window warning or stock-tank warning is pushed to the deadline list (`observe-alerts.ts:860-900`).
- `explainCode` has no `PUMP_DEPENDENT_ORDER_BLOCKED`, `IRRIGATION_ASSET_FAILED` or `NO_POWER` copy (`language.ts:3-30`), and `GLOSSARY` has no `pump`, `stock water`, `pressure` or `derated` term (`glossary.ts:18-430`).
- NAV and storm effects are silent: the write-down is folded into the aggregate (`scoring-nav-helpers.ts:35-48`) with no pump receipt.

## Proposed UX

- **Buildings & works > Water (Guided Farm):** `Pump P-1` row with a condition bar, `Condition 64%`, `Inspect in 8 days`, `Irrigation` / `Stock water` chips, `Serves: Field 2, Field 3, Herd 1` and a power chip (`Grid` or `Generator`).
- **Pump card:** id, condition, due day and countdown, status word, served list, power state, last inspected, and `Inspect` / `Repair` buttons.
- **Pressure strip:** a three-state meter (`normal`, `low`, `off`) with one plain sentence - "Pressure is low: Field 2 gets about half water until the pump is repaired." No hydraulics lesson.
- **Blocked-order banner (field card and plan):** `Field 2 irrigation blocked - pump P-1 has failed.` with `Repair pump`, `Cancel order` and `Queue`. A post-dispatch block reuses the same banner once per field per day.
- **Water service panel:** each field and herd with `served`, `derated` or `blocked`, plus active and queued orders and the shared pump.
- **Stock-water card:** trough level, freeze exposure, heater option and cost, and `Pump P-1 failed - stock water stopped` when applicable.
- **Repair sheet (preview):** crew, machine, days, cost, condition after, and `Will resume: Irrigate Field 2, water Herd 1`.
- **Receipts:** inspection, failure, blocked-order notice, repair recovered-service, NAV line.
- **Empty state:** "No pump yet. Pumps move water for crops and animals. Add one from the Shop."
- **Primary flow:** schedule irrigation -> blocked banner names the pump -> open the pump card -> inspect -> repair preview -> confirm -> order resumes and the tank refills -> recovered-service receipt.
- **Manual:** a pump table with condition, due day, service factor, served fields and herds, power state and `Inspect` / `Repair` / `Construct` / `Schedule inspection`.
- **AI cockpit:** a Water systems panel with pump id, condition, due day, service factor, blocked order ids, power state, the model's calls and the recovered service after repair - quiet, read-only.

## Data and server needs

- Render pump/well rows from `desks.infrastructure.assetWatch` (`observe-views.ts:1959-1980`, `observe-views.ts:2253`).
- Expose `waterServiceAvailable`, `serviceFactor`, `daysUntilDue` and `overdueDays` from `get_infrastructure_status` (`registry/infrastructure.ts:391-443`).
- Project `waterSystemStatus` (`water-operations.ts:272-330`) onto the herd card and the water service panel instead of raw reserve.
- Distinguish an irrigation pause from a weather pause and keep `PUMP_DEPENDENT` orders paused with a resume action (`infrastructure-assets.ts:2844-2882`, `scheduler/index.ts:977-984`).
- Derive and publish one pressure state (`normal` / `low` / `off`) from pump service and installed capacity rather than inventing it in the browser.
- Connect the pump to the power seam if `No power` is to be promised (`power-system.ts:786-794`).
- Push pump due days, drought windows and stock-tank lows into the deadline list (`observe-alerts.ts:860-900`); add catalog actions `pump-inspect`, `pump-repair`, `pump-construct`, `schedule-inspection`.

## Accessibility

- Pressure is a word and a number, never a colour alone; `low` and `off` carry a plain sentence.
- The blocked banner is announced politely and keyboard reachable; focus returns to the blocked order after repair.
- The service list is a text table alternative to any chip row.
- Volumes, depths and money carry units and separators; no raw `PUMP_DEPENDENT_BLOCKED` reaches the player.
- Reduced motion keeps the gauge and tank updates instant and readable.

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation delivers water to a field and animals drink from a stock tank.
- **Likely misconception:** a pump that runs delivers water everywhere. The pump card must show the service list and pressure state so a derated or blocked field is visible.
- **First success:** repair pump P-1 and see the blocked irrigation order resume and `Water system normal` return.
- **Teaching order:** read the pressure state, what the pump serves, blocked orders, power dependency, then stock water and freeze exposure.
- **Safe practice:** a low-condition pump that warns before it fails, so the first repair happens under no time pressure.

## Usability risks

- **Scheduling irrigation without noticing the pump is failed or unpowered** - prevention: the order preview checks pump and power state; recovery: the banner offers `Repair pump`, `Cancel order` and `Queue`.
- **Assuming a dispatched order delivered water** - prevention: a post-dispatch blocked notice emitted once; recovery: the notice links to the pump and pauses the order instead of skipping the day.
- **Panicking at the pressure meter** - prevention: `low` and `off` carry a sentence, not just a colour; recovery: the card links to repair or to the generator when power is out.
- **Trust risk: a herd losing water with no cause shown** - prevention: the herd card reads `Pump P-1 failed`; recovery: one `Repair` action and a recovered-service receipt.

## Emotional experience and pacing

- **Before:** a hot week and a field or herd that needs water - a low hum of urgency.
- **During:** diagnostic focus on the pump card, the pressure state and the service list.
- **After:** relief as the tank fills and the irrigation runs again.
- **Peak and ending:** water returning after the repair is the peak; the recovered-service receipt is the ending, showing exactly what came back.

## Juice and feedback moments

- **Pressure recovers** (level 2): the meter eases from `low` to `normal` and the field chip clears; reduced motion: instant value with the word; sound: a soft pump hum, opt-in.
- **Blocked-order banner** (level 1): a compact strip naming the field, pump and reason; reduced motion: same; sound: none.
- **Stock tank refills** (level 2): the trough level rises and the freeze chip fades; reduced motion: final level shown; sound: none.
- **Repair resumes irrigation** (level 3, milestone): the order starts and the field card clears; reduced motion: instant state; sound: none.

## Open questions

- Should a failed pump block new irrigation orders, or let them queue with a clear pause?
- Is stock water more urgent than irrigation to a student, and should the herd card rank it first?
- What pressure vocabulary (`low`, `derated`, `off`) is clearest without teaching hydraulics?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a pump failure stops.
- [ ] A blocked irrigation order names the pump and offers a fix.
- [ ] Repair restores irrigation and stock water visibly.
- [ ] A post-dispatch failure is reported rather than silently delivering no water.
- [ ] The 110-day inspection clock and condition are visible.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Pump-dependent order gating before and after dispatch is engine-owned (`infrastructure-assets.ts:2711-2744`, `infrastructure-assets.ts:2844-2882`).
- Water service effects on irrigation and stock water must be exposed as structured status (`water-operations.ts:272-330`).
- Power availability and its interaction with the pump come from the power seam (`power-system.ts:177-190`).
- Storm damage and NAV pricing come from the engine (`scoring-nav-helpers.ts:35-48`).
- The 110-day clock and inspection risk are engine rules (`infrastructure-service.ts:69-70`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
- **Still open** (this report's own Gaps):
  - Pump assets are invisible in the Water desk: the Drainage card's filter excludes `pump` (`water-desk.tsx:369-373`) and the record list keys on record kind, while infrastructure assets project as kind `asset` (`records.ts:78-83`). - still open
  - The blocked irrigation order has no dedicated surface: the tool returns `IRRIGATION_ASSET_FAILED` (`field-work-irrigation-gates.ts:56-66`), but no banner names the pump, lists the field, or offers `Repair pump` / `Cancel order` / `Queue`. - still open
  - A post-dispatch failure is one notice line (`infrastructure-assets.ts:2861-2878`) buried in the generic Inbox; the order is not visibly paused with a next action in the plan. - still open
  - Stock water on the herd card is a bare `waterReserveL` read (`animals-desk.tsx:798`), not the engine's `waterSystemStatus` (`water-operations.ts:272-330`); a failed pump shows as zero reserve with no cause. - still open
  - No pressure state exists: there is nothing between the pump asset's condition and the irrigation order, so `normal` / `low` / `off` cannot be shown honestly without new derived state. - still open
  - Power and pump are not connected: the prompt's `No power - pump idle` has no engine backing, because no pump path reads the power seam. - _likely addressed - verify_ (wave: "power & backup card")
  - `desks.infrastructure.assetWatch` pairs well and pump rows (`observe-views.ts:1959-1960`, `observe-views.ts:1980`) and is projected every turn (`observe-views.ts:2253`), but nothing renders it. - still open
  - No pump deadline, low-condition warning, drought-window warning or stock-tank warning is pushed to the deadline list (`observe-alerts.ts:860-900`). - still open
  - `explainCode` has no `PUMP_DEPENDENT_ORDER_BLOCKED`, `IRRIGATION_ASSET_FAILED` or `NO_POWER` copy (`language.ts:3-30`), and `GLOSSARY` has no `pump`, `stock water`, `pressure` or `derated` term (`glossary.ts:18-430`). - still open
  - NAV and storm effects are silent: the write-down is folded into the aggregate (`scoring-nav-helpers.ts:35-48`) with no pump receipt. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
