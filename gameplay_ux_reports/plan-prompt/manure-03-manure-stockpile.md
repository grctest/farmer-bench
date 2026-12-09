# Manure stockpile - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-03-manure-stockpile.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `manage_manure` can register a stockpile, haul, spread through the amendment path and run compost, and `apply_manure` covers field application, but the pile has no card, gauge, weather-exposure chip, upgrade comparison or compliance summary in the dashboard.

## What the prompt asks for

- The stockpile as friendly starter storage: cheapest per kg, smallest overflow fine, most weather-exposed.
- The trade-off shown honestly: low cost and capacity versus exposure and spread rules.
- Hauling and land return taught with setbacks and the winter ban.
- Mass honesty: what the herd adds, what the pile holds, what the field receives.
- Light but real compliance - the stockpile still counts toward the MMP and storage cap.
- A reason to upgrade to a pit or lagoon later.
- Guided Farm Stockpile card with fill gauge and weather note, spread suggestion, storm/full inbox card.
- Manual Manure tools and Barn/Compliance records.
- AI trace of haul and spread with the mass balance.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Register stockpile and view fill | partial | partial | no | `manage_manure` register/status is a specialist tool (`action-catalog.ts:624-640`) or tool-list entry (`PlayScreen.tsx:667-792`) |
| Fill gauge and overflow fine | no | no | no | No storage entity in the map, HUD or Holdings (`farm-board.tsx`, `holdings-card.tsx`) |
| Weather exposure warning | partial | partial | no | Weather card shows today/7-day forecast (`weather-card.tsx`; `observation.ts:149-170`), but it is not tied to the pile |
| Haul / spread | partial | partial | no | `manage_manure` haul and `apply_manure` are generic forms (`schema-form.tsx`); no gate preview |
| Compost build/turn/apply | partial | partial | no | `manage_manure` actions `pile`/`turn`/`apply` |
| Upgrade comparison (stockpile/pit/lagoon) | no | no | no | No storage comparison surface |
| MMP / fee / storage cap | partial | partial | no | `get_mmp_status`/`file_report` tools (`compliance.ts:480,775`); generic deadline list (`evidence-lists.tsx:272-356`) |
| Mass balance | no | no | no | No reconciliation view |

## Gaps

- No stockpile card, numeric gauge, condition, overflow fine or weather-exposure chip.
- No comparison of stockpile versus pit versus lagoon on cost, capacity, fine, footprint or exposure - the upgrade decision is invisible.
- The spread dialog shows raw schema fields with no setback pass/fail, winter status, rate cap or nutrient preview.
- Storm runoff risk is not connected to the pile even though the weather forecast is available.
- Compliance (MMP, storage cap) is not summarized near the storage.
- Haul mass and field nutrient change are not reconciled for the player.

## Proposed UX

- **Stockpile card** in the Manure hub: fill gauge ("64% - 8,200 / 12,800 kg"), smallest overflow fine, condition, and a weather exposure chip ("rain forecast - runoff risk") with a Cover / Haul action.
- **Storage comparison table**: stockpile, pit and lagoon as columns - cost per kg, capacity, overflow fine, footprint, exposure - with the current kind highlighted and a plain note ("a stockpile is cheapest but must be spread often").
- **Spread dialog**: field picker, gate list, winter status, rate cap, nutrient preview, cost.
- **Compliance strip**: animal units, MMP status, fee due, next deadline.
- **Upgrade nudge** after a second overflow or a no-spread winter, linking to the comparison.
- **Empty state**: "No storage yet. A stockpile is the cheapest start if you can spread often."
- Primary flow: notice pile and weather -> haul/compost/spread -> gates and cost -> field nutrient update -> compliance check -> consider upgrade.

## Data and server needs

- `TurnContext` needs `ManureStorageView` (kind, capacity, stored kg, percent, overflow fine, condition, exposure) and a `StorageOptionView` for the comparison; storage state exists under `state.extendedSystems.manureStorage` but is not projected in `observation.ts`.
- Protocol: those views in `protocol.ts`; route `GET /api/sessions/:id/manure`.
- Gate results and nutrient credit belong in `PreviewResult.details` (`protocol.ts:690-698`).
- `records.ts` skips `events`/`evidence` (`records.ts:15-29`); compliance and storage data need explicit projection.
- `redactSeeds` (`observation.ts:22-36`) is not relevant here.

## Accessibility

- The gauge has a numeric percent and a word.
- Weather exposure is text plus icon.
- Setbacks are a labelled list, not only a map.
- kg and tonnes are labelled with conversions on hover.
- Reduced motion stops the pile animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The pile shows capacity, fill and overflow fine before a spill.
- [ ] The stockpile-versus-pit-versus-lagoon comparison is understandable.
- [ ] Setbacks and the winter gate are shown before spreading.
- [ ] Mass leaving the pile arrives at the field or compost, and a refused spread changes nothing.

## Core dependencies (out of scope)

- Capacity, per-kg cost, overflow fine and inflow are engine constants.
- Setback, winter-spread and nutrient rules are engine; the UI displays them.
- MMP fee and penalty rules are server-side compliance.
- Storm runoff is a weather-driven engine effect; the UI can warn but not compute it.
