# Manure pit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-01-manure-pit.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `manage_manure` can register a pit, read status, haul, sell, build/turn compost and apply finished compost, and `apply_manure` handles field spreading, but there is no pit card, fill gauge, compost card, spread gate dialog or compliance card.

## What the prompt asks for

- Daily accumulation visible: kg in, percent full, days until full, overflow fine at stake.
- Haul, compost and spread as real mass movement with nothing minted.
- The compost ritual: three turns, sixty days of cure, roughly half the mass finished.
- Spreading gated by 30 m from water and wells, 90 m from houses, plus the winter ban.
- Compliance as a winnable calendar: MMP over 500 AU, filing fee, annual fee, dated penalties and a next action.
- The pit is recoverable: a missed haul is a cost and a warning, not a dead end.
- Guided Farm Manure hub, storage card with fill gauge, spread suggestion, near-full inbox card.
- Manual Manure tools, Barn/Compliance records, field picker for spreading.
- AI trace of haul/compost/spread with mass, nutrients and cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Register pit and view fill | partial | partial | no | `manage_manure` (`action: register/status`) is a specialist tool (`action-catalog.ts:624-640`) or tool-list entry (`PlayScreen.tsx:667-792`); result is text |
| Fill gauge, days to full, overflow fine | no | no | no | No storage entity in the map, Holdings or HUD (`farm-board.tsx`, `holdings-card.tsx`) |
| Haul manure | partial | partial | no | `manage_manure` action `haul`; generic form (`schema-form.tsx`) |
| Build/turn compost | partial | partial | no | `manage_manure` actions `pile`/`turn`; no windrow cards |
| Apply finished compost | partial | partial | no | `manage_manure` action `apply` through the amendment path; field picker is an entity select (`entity-options.ts:41-61`) |
| Spread with setback/winter gates | partial | partial | no | `apply_manure` is a specialist tool; the schema lists setback inputs but no pass/fail preview (`src/farmbench/tools/registry/manure.ts:762-768`) |
| MMP compliance card | partial | partial | no | `get_mmp_status`/`file_report` tools (`src/farmbench/tools/registry/compliance.ts:480,775`); deadlines list is generic (`evidence-lists.tsx:272-356`) |
| Nutrient change on field | partial | partial | no | Field tile shows crop/stage/acres only (`view-model.ts:72-88`); journal text result |
| Mass balance pit -> field/compost | no | no | no | No reconciliation view |

## Gaps

- Manure storage is not a first-class entity in any view: no barn card, gauge, condition, days-to-full or fine figure.
- The Manure hub (Storage / Compost / Land return / Compliance tabs) does not exist; every action is a separate hidden tool.
- The spread dialog shows raw schema fields; no distance-to-water/well/house pass-fail, winter status, nutrient preview or cost before confirm.
- Compost has no turns-done/cure-days card or finished-mass estimate.
- Compliance is a deadline list entry at best; no AU count, threshold meter, fee panel or filing action.
- Mass balance and the field nutrient change are invisible; the player cannot see what left the pit arrive at the field.

## Proposed UX

- **Manure hub card** on the barn/building: tabs Storage / Compost / Land return / Compliance.
- **Pit card**: fill gauge ("82% - nearly full"), capacity, kg stored, days to full, overflow fine, condition and Haul / Spread buttons.
- **Spread dialog**: field picker with a gate list (water 30 m, well 30 m, house 90 m - pass/fail), winter status, rate cap, nutrient preview and cost; Confirm disabled with the failing reason.
- **Compost yard**: windrow cards with "Turn 2 of 3 - 18 days curing", estimated finished kg and Apply when ready.
- **Compliance card**: animal units, MMP required/exempt with reason, threshold meter, filing fee, annual fee range, late penalty, next deadline and a File / Pay action.
- **Field nutrient card** after an application, one line per nutrient, linked to the journal.
- Primary flow: notice gauge -> haul or spread -> confirm gates/cost -> mass moves -> field card updates -> compliance check.

## Data and server needs

- `TurnContext` needs `ManureStorageView` (kind, capacity, stored kg, percent, days to full, overflow fine, condition), `CompostWindrowView` (stage, turns, cure days, finished kg) and `MmpStatusView` (AU, required, fees, deadlines, filing ids).
- Protocol: those views in `protocol.ts`; routes `GET /api/sessions/:id/manure` and `GET /api/sessions/:id/compliance/mmp`.
- The spread preview must return each gate's pass/fail and the nutrient credit in `PreviewResult.details` (`protocol.ts:690-698`), not just a message.
- `records.ts` walks state generically (`records.ts:135-185`), but storage internals are only partially labelled; a deliberate projection is safer than relying on the generic record detail.
- `redactSeeds` (`observation.ts:22-36`) is not relevant; the field nutrient delta should come from the engine.

## Accessibility

- Gauges pair color with a number and a word ("82% - nearly full").
- Setback results are a labelled list as well as any map ring.
- Units are kg and tonnes, always labelled, with conversions on hover.
- The spread dialog traps focus and is fully keyboard-operable.
- Reduced motion stops the fill-level pulse.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Fill level, days to full and overflow fine are visible before a spill.
- [ ] Every spread shows all setback gates and the winter gate before confirmation.
- [ ] Hauling reconciles: mass leaving the pit arrives at the field or compost.
- [ ] A missed deadline produces a specific penalty and a next action, and a rejected action never mints cash or nutrients.

## Core dependencies (out of scope)

- Capacity, overflow fine, per-kg pricing, daily manure yield and compost shares are engine constants.
- Setback distances, winter-spread dates and nutrient effects are engine rules; the UI displays them.
- MMP thresholds, fees, penalty percentage and the Night posting are server-side compliance.
- A field-scout read of pit fill and days-to-full is not currently exposed; the UI uses the barn card until it is.
