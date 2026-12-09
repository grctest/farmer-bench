# Water-right acquisition - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-03-water-right-acquisition.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** `buy_water_right` is reachable in More tools and Manual with a schema-driven form, but there is no purchase wizard, price breakdown, feasibility checklist, rights dossier, renewal reminder or expiry surface.

## What the prompt asks for

- Make a water right an understandable, dated asset: `WR-<field>` / `WELL-<field>`, acres, annual limit, expiry and remaining volume.
- Show the price as plain line items before purchase so a student can reason about limit, flow, years and acres.
- Run a clear feasibility check before money moves, and never take cash for an application that cannot work.
- Teach renewal: an expiring right turns irrigation off, and the reminder arrives first.
- Keep every refusal specific, non-destructive and paired with the next valid action.
- Provide a Rights list under Holdings, a dossier per field, a buy wizard and an AI view of the application.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy water right | partial | partial | no | Specialist action only (`src/_astro/src/game/action-catalog.ts:624-640`), reachable via More tools (`tool-index-dialog.tsx`); `buy_water_right` at `src/farmbench/tools/registry/water.ts:256` |
| Size the right (field, source, acres, limit, years) | partial | partial | no | Inputs are generated from the tool schema (`action-catalog.ts:544-561`); `fieldId` is an entity picker, `sourceId` is free text/enum, `acres` and `years` are raw numbers |
| Price breakdown before purchase | no | no | no | Price is computed server-side as `annual_limit_ml x 2,500 x years + max_flow_lpm x 100 x years + acres x 1,000` (`water.ts:307-309`) and only returned after the call |
| Feasibility checklist | no | no | no | Gates run inside the tool (`water.ts:330-430`); the form shows only "missing required" before submit (`src/_astro/src/components/forms/schema-form.tsx`) |
| Rights list / dossier | no | partial | no | Records lists the right id only; `DETAIL_KEYS` omit limit/expiry/remaining (`src/_elysia/app/src/sessions/records.ts:45-62`) |
| Expiry reminder / renewal | no | no | no | No expiry field reaches the client; `buy_water_right` can create a new right but the UI never says when to renew |
| Refusal with the failing row visible | partial | partial | no | Refusals appear as tool-envelope lines in the local journal (`src/_astro/src/game/language.ts:132-153`); no checklist row stays open |
| Cash before/after | partial | partial | no | Header shows cash (`src/_astro/src/game/feedback.ts:33-46`); the dialog does not show the purchase delta |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No wizard.** The purchase is one flat generated form: `Source id`, `Field`, `Acres`, `Years` and other schema keys, with no step order, map thumbnail or source cards.
- **No price line items.** The player cannot see `25 ML x 2,500¢ x 3 years` before committing; the total appears only in the tool result.
- **No feasibility preview.** `water` is not a dry-run domain (`src/farmbench/tools/registry.ts:218-230`), so the Preview button returns "This tool does not support dry-run preview" (`src/_elysia/app/src/sessions/manager.ts:669-734`). The first feasibility feedback is after submission.
- **No rights inventory.** Holdings has animals, equipment, workers, buildings and inventory only (`holdings-card.tsx`); water rights are not a holding. Records is a flat id list (`records-dialog.tsx:76-105`).
- **Expiry is invisible.** Neither the field observation nor the records projection exposes per-right expiry, so renewal can only be discovered from a failed irrigation.
- **Cash risk.** The dialog does not show the total or cash after; `INSUFFICIENT_FUNDS` comes back with `requiredCents`/`cashCents` buried in a tool line.
- **Source card is a text field.** `sourceId` has no well/river cards with reliability, tariff and drought behaviour.

## Proposed UX

- **Rights section in Holdings / a `Water rights` list** (Guided: a `Rights` tab on the Water card; Manual: `Holdings > Water rights`): columns `Right`, `Field`, `Source`, `Acres`, `Limit`, `Remaining`, `Expires`, `Status` (`active`, `expiring`, `expired`) and a row action `Renew` / `View dossier`.
- **Purchase wizard** opened from a field chip (`No right`), the Water card or Shop > Water:
  1. **Field and source:** field picker with a small map thumbnail; Well and River cards showing `reliability`, `energy tariff`, `drought behaviour in one sentence`.
  2. **Sizing:** acres slider capped at field size, annual limit in ML with a "typical for this field" hint, years stepper (1-10). A live helper: `Covers 40 ac - about 3 passes at flowering`.
  3. **Review:** the line-item price card (`Annual limit 25 ML x 2,500¢ x 3 years`, `Flow 150 LPM x 100¢ x 3 years`, `Acres 40 x 1,000¢`, bold total), the expiry line (`Expires at the start of year 4 - in 1,096 days`), the renewal reminder date and the feasibility checklist.
- **Feasibility checklist:** one row per gate with icon + sentence: parcel can be irrigated, acres cover the field, cash available, no active burst, soil not saturated. A failing row expands to its fix (`Increase acres`, `Repair burst`, `Choose a smaller field`). The confirm button reads `Buy for 78,000¢` and is disabled while a row fails.
- **Right dossier:** a permanent drawer with the same facts, the irrigation history, a NAV line and `Renew`.
- **Primary flow:** (1) the field chip says `No right`; (2) the wizard opens sized to the field; (3) the checklist turns green row by row as the player sizes it; (4) confirm posts cash once; (5) the chip becomes `Well right`, the rights list gains a row and the journal records the purchase; (6) an inbox reminder arrives 30 days before expiry.

## Data and server needs

- Project per-right identity into `TurnContext`: `rightId`, `fieldId`, `sourceId`, `acres`, `annualLimitMl`, `usedMl`, `remainingLitres`, `expiryYearIndex`, `energyCostCentsPerKwh`; plus catalog source rows and `droughtSeverity`.
- Add `waterRights` to `EntityRecordView.detail` (or a dedicated `WaterRightView` in `protocol.ts:614-671`) so Holdings and Records can list them.
- Enable dry-run preview for `water` or add a dedicated `previewWaterRight` route that returns the price lines and feasibility rows without mutating state.
- Return structured refusal data (`field: 'acres'`, `fieldAcres`, `acres`, `requiredCents`, `cashCents`, `enablingTool`) and render it on the checklist row.
- Generate a renewal deadline with `enablingTool: 'buy_water_right'` so the inbox/deadline list can remind before expiry.
- Post a purchase receipt (right id, limit, acres, expiry, cost) to the inbox.

## Accessibility

- Wizard is keyboard navigable with a progress list (`Field`, `Size`, `Review`); each step can be revisited without losing inputs; focus is trapped and returned.
- Pass/fail rows use icon + text, not colour alone; the checklist has an `aria-live` summary.
- Money uses grouped digits, a currency unit and tabular figures; the price breakdown has one plain-language summary sentence for screen readers.
- Sliders have a text input alternative and announce their value.
- Reduced motion: no step transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy a right from a field card without reading JSON or a tool name.
- [ ] The price is broken into understandable lines before purchase.
- [ ] Covered acres and expiry are shown before and after purchase.
- [ ] A failed feasibility row is specific and offers the next action.
- [ ] A refused application posts no cash.
- [ ] The right appears in Holdings and on the field card immediately.
- [ ] Expiry produces an inbox reminder before it lapses.
- [ ] Renewing extends the expiry and shows the new date.

## Core dependencies (out of scope)

- Price components and source flow/limit values are catalog and engine truth (`src/farmbench/catalog/data/water/water.json`, `water.ts:307-309`).
- Expiry arithmetic and the year boundary are engine rules.
- Feasibility gate order and rejection codes are engine rules; the UI maps them to sentences.
- NAV treatment of rights is engine scoring.
